# ADR-0003: Kiến trúc Backend – Modular Monolith (Java 21 + Spring Boot 3) và Đánh giá Spring Modulith

- **Trạng thái**: Đã chấp thuận (triển khai ở GĐ1), có **bổ sung ngày 2026-12-03** ở mục 4
- **Ngày**: 2026-12-02
- **Nguồn học hỏi**: Thực tiễn kiến trúc Spring Boot hiện đại, chuẩn lỗi RFC 7807 và yêu cầu mục tiêu số 3 (ôn phỏng vấn Java Backend chuyên sâu).

---

## 1. Bối cảnh & Vấn đề

Backend của MathLab VN xử lý 8 miền nghiệp vụ liên kết chặt với nhau: xác thực (`auth`), người dùng (`user`), lớp học (`classroom`), bài thí nghiệm (`experiment`), giao bài (`assignment`), nộp & chấm bài (`submission`), thống kê kết quả (`analytics`), và trình chiếu thời gian thực (`realtime`).

- Nếu tách **Microservices** ngay từ đầu: tốn gấp nhiều lần RAM/CPU khi chạy Docker (vượt quá chi phí vận hành của một dự án giáo dục/KHKT), phát sinh bài toán distributed transaction phức tạp không cần thiết khi nộp bài, làm chậm tiến độ phát triển của đội nhỏ.
- Nếu viết **Monolith phân tầng ngang truyền thống** (`controllers/`, `services/`, `repositories/` gom chung mọi tính năng): các class gọi chéo hỗn loạn ("Big Ball of Mud"), rất khó bảo trì và thiếu điểm nhấn kiến trúc khi đi phỏng vấn Java Backend.

---

## 2. Quyết định

### 2.1. Chọn kiến trúc **Modular Monolith** tổ chức `package-by-feature`
Triển khai một ứng dụng Spring Boot 3.x (Java 21) duy nhất, chia thành các module nghiệp vụ độc lập:
```text
vn.mathlab
 ├── auth          (JWT access/refresh, SecurityFilterChain, phân quyền)
 ├── user          (User entity, hồ sơ giáo viên/học sinh)
 ├── classroom     (Classroom, Enrollment, mã tham gia lớp joinCode)
 ├── experiment    (Experiment, ExperimentVersion JSONB, ShareLink, Schema Validator)
 ├── assignment    (Assignment giao phiên bản bài thí nghiệm cho lớp)
 ├── submission    (Submission, chấm điểm tự động @Transactional)
 ├── analytics     (Truy vấn thống kê tỉ lệ dự đoán đúng, phân bố đáp án, HS chưa nộp)
 ├── realtime      (WebSocket STOMP đồng bộ tham số trình chiếu & đếm bài nộp)
 └── common        (ProblemDetail RFC 7807, phân trang chuẩn, auditing, cấu hình chung)
```
Bên trong mỗi module vẫn tuân thủ luồng chuẩn `controller → service → repository`; Entity JPA chỉ nằm nội bộ trong module sở hữu, dữ liệu trao đổi ra ngoài bắt buộc qua **Java 21 `record` DTO** (ánh xạ bằng **MapStruct**).

### 2.2. Đánh giá chi tiết **Spring Modulith** (Ưu điểm vs Nhược điểm)

Để kiểm soát ranh giới giữa các package trên, chúng ta cân nhắc tích hợp **`spring-modulith-starter-core` + `spring-modulith-starter-test`**:

| Khía cạnh | Ưu điểm khi dùng Spring Modulith | Nhược điểm / Chi phí đánh đổi |
|---|---|---|
| **Kiểm tra ranh giới tự động** | Chỉ với 1 bài test JUnit 5 `ApplicationModules.of(MathLabApplication.class).verify()`, ArchUnit bên dưới sẽ **chặn ngay lúc chạy test** nếu `submission` chọc thẳng vào `ExperimentRepository` nội bộ của `experiment` hoặc nếu có phụ thuộc vòng (cyclic dependency). | Đòi hỏi kỷ luật đặt quyền truy cập (`package-private` cho `repository` và `entity`, chỉ `public` các `Service` API hoặc dùng `@NamedInterface`). Lúc mới làm quen dễ gặp lỗi biên dịch/test nếu import tắt Entity sang module khác. |
| **Giao tiếp lỏng & Giao dịch** | Hỗ trợ sẵn `@ApplicationModuleListener` (kết hợp `@TransactionalEventListener`) để phát sự kiện nội bộ – ví dụ khi `submission` lưu bài nộp xong thì bắn `SubmissionCreatedEvent` sang `realtime` (đẩy WebSocket) và `analytics` (xóa cache Redis) mà không khóa cứng các module với nhau! | Nếu dùng thêm tính năng `spring-modulith-starter-jpa` (Event Publication Registry lưu bảng `event_publication` trong DB), sẽ sinh thêm bảng hạ tầng riêng ngoài Flyway nếu không cấu hình rõ. |
| **Tài liệu & Phỏng vấn Java** | Tự động sinh sơ đồ thành phần C4/PlantUML từ code thật (`Documenter`); là chủ đề **cực kỳ ghi điểm** trong phỏng vấn Senior/Mid Java Backend hiện nay (chứng minh tư duy thiết kế ranh giới miền DDD thực tế chứ không chỉ lý thuyết). | Với các truy vấn báo cáo tổng hợp ở module `analytics` cần `JOIN` nhiều bảng (`submissions`, `enrollments`, `users`), nếu cấm truy cập bảng chéo hoàn toàn qua API Java sẽ dễ sinh N+1 hoặc tốn RAM ghép dữ liệu trên bộ nhớ. |

**Đề xuất cân bằng thực dụng (Pragmatic Approach)**:
- **DÙNG** `spring-modulith-starter-core` và `spring-modulith-starter-test` (không bật bảng `event_publication` tự động để giữ toàn quyền kiểm soát schema cho Flyway).
- Các module ghi dữ liệu (`auth`, `classroom`, `experiment`, `assignment`, `submission`) đóng kín `Entity` và `Repository` (chỉ giao tiếp qua `public` Facade/Service hoặc Domain Event).
- Riêng module chỉ-đọc **`analytics`** được phép sử dụng Read-Model / Native SQL hoặc JPQL chiếu thẳng sang DTO Projection trên các bảng cơ sở dữ liệu (vì cùng chung 1 PostgreSQL database) để đạt hiệu năng truy vấn cao nhất với Index tối ưu!

### 2.3. Khai thác tính năng hiện đại của Java 21 & Chuẩn hóa lỗi RFC 7807
- **`record`**: Dùng cho toàn bộ Request/Response DTO và các sự kiện miền bất biến.
- **`sealed interface` + Pattern Matching (`switch`)**: Dùng trong bộ chấm điểm tự động (`GradingRule`: `MultipleChoiceRule`, `NumericToleranceRule`, `InteractionGateRule`) để trình biên dịch kiểm tra vét cạn mọi trường hợp không cần `default` thừa.
- **Virtual Threads (`spring.threads.virtual.enabled=true`)**: Tận dụng luồng ảo nhẹ của Java 21 cho các tác vụ I/O đồng thời (PostgreSQL, Redis) khi cả lớp 45 học sinh bấm nộp bài cùng một giây cuối giờ.
- **Chuẩn lỗi RFC 7807 (`org.springframework.http.ProblemDetail`)**: `@RestControllerAdvice` trả lỗi nhất quán có `type`, `title`, `status`, `detail`, `timestamp` và danh sách lỗi trường `errors` bằng tiếng Việt rõ ràng.

---

## 3. Hệ quả

- **Ưu điểm**: Triển khai gọn chỉ 1 file `.jar` trong Docker Compose, dễ debug, ranh giới module sạch có test tự động bảo vệ, và cung cấp kho ví dụ thực chiến phong phú cho chuỗi tài liệu ôn phỏng vấn `docs/interview/`.
- **Nhược điểm**: Cần giữ đúng quy tắc không lộ JPA Entity của module này sang chữ ký hàm `public` của module khác (ngoại trừ khóa ngoại lưu theo kiểu định danh `UUID` thay vì `@ManyToOne` xuyên ranh giới module).

---

## 4. Bổ sung ngày 2026-12-03 — Chốt Spring Boot 4.2 thay vì 3.x

Khi bắt tay triển khai GĐ1, Spring Initializr (`start.spring.io`) đã **ngừng sinh dự án cho Spring Boot 3.x** (chỉ còn hỗ trợ `>= 4.0.0`). Chúng tôi chọn **Spring Boot 4.2.0** thay cho "3.x" viết trong bản ADR gốc, vì:

1. Đây là dòng GA hiện hành, có vòng đời hỗ trợ dài hơn hẳn 3.5 (dòng 3.x cuối cùng).
2. Mục tiêu số 3 của đề tài là ôn phỏng vấn Java Backend — học đúng stack mà thị trường đang tuyển có lợi hơn học dòng sắp hết hỗ trợ.
3. Đi kèm Spring Modulith 2.2.0 (bản GA), khớp với quyết định ở §2.2.

**Hai khác biệt kỹ thuật đáng nhớ** (hay bị hỏi khi phỏng vấn về nâng cấp phiên bản):

| Khía cạnh | Spring Boot 3.x | Spring Boot 4.x (đang dùng) |
|---|---|---|
| Thư viện JSON | `com.fasterxml.jackson.*` (Jackson 2) | **`tools.jackson.*` (Jackson 3)** — đổi cả `groupId` lẫn tên gói; `JsonNode.asText()` nay là `asString()`, và `JacksonException` đã thành *unchecked*. |
| Starter & test slice | `spring-boot-starter-web`, `org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest` | **`spring-boot-starter-webmvc`**, `org.springframework.boot.webmvc.test.autoconfigure.WebMvcTest` — các starter được tách nhỏ theo công nghệ. |

Kéo theo đó, `com.networknt:json-schema-validator` phải dùng dòng **3.x** (bản chạy trên Jackson 3). API của thư viện này cũng đổi: `JsonSchemaFactory`/`JsonSchema`/`ValidationMessage` nay là `SchemaRegistry`/`Schema`/`Error`.

Phần còn lại của ADR này (Modular Monolith, `package-by-feature`, Spring Modulith core + test, `record` DTO, `sealed interface` cho bộ chấm, Virtual Threads, RFC 7807) **giữ nguyên không đổi**.
