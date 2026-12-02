# Ôn Phỏng Vấn Java Backend – GĐ0: Thiết Kế Hệ Thống & Kiến Trúc Tổng Thể

> Dù GĐ0 chưa viết code Java (code bắt đầu từ GĐ1), các quyết định trong `docs/adr/0001..0004` chính là phần **System Design & Architecture** thường xuất hiện ở vòng phỏng vấn kỹ thuật Junior+/Mid/Senior Java Backend.

---

## 1. Các khái niệm cốt lõi đã áp dụng trong thiết kế MathLab VN

1. **Modular Monolith vs Microservices** (`docs/adr/0003-kien-truc-backend-modular-monolith-va-spring-modulith.md`):
   - Tách ranh giới nghiệp vụ theo chiều dọc (`package-by-feature`: `auth`, `classroom`, `experiment`, `assignment`, `submission`, `analytics`, `realtime`) bên trong một đơn vị triển khai duy nhất.
   - Giữ được giao dịch **ACID cục bộ** trên cùng một PostgreSQL, chi phí vận hành thấp, nhưng code sạch và đủ điều kiện tách một module (ví dụ `realtime`) ra dịch vụ riêng trong tương lai nếu quy mô tăng vọt.
2. **Kiểm chứng kiến trúc tự động với Spring Modulith / ArchUnit**:
   - Dùng kiểm thử tự động ngăn chặn một module truy cập trực tiếp `Entity` hoặc `Repository` nội bộ của module khác; giao tiếp liên module qua Public Service API hoặc Domain Events (`@ApplicationModuleListener`).
3. **Mô hình dữ liệu lai Quan hệ + `JSONB` (Hybrid Relational–Document)** (`docs/adr/0004-luu-tru-jsonb-phien-ban-cache-va-bao-mat-realtime.md`):
   - Các trường dùng để lọc, phân trang, kiểm tra quyền (`owner_id`, `grade`, `engine`, `visibility`) đặt thành cột quan hệ chuẩn có B-Tree Index.
   - Phần cấu trúc đề đa hình (`ExperimentSpec`) và bài làm (`answers`) lưu dạng `JSONB` của PostgreSQL 16, được kiểm tra chặt bằng JSON Schema Validator (`networknt`) trước khi ghi xuống DB.
4. **Mẫu thiết kế Bất biến cho lịch sử phiên bản (Immutable Snapshot Pattern)**:
   - Tách `Experiment` (chứa con trỏ `current_version_id` và cột `@Version` cho Optimistic Locking) khỏi `ExperimentVersion` (bảng chỉ thêm mới – append-only). `Assignment` tham chiếu tới `experiment_version_id` để đảm bảo tính toàn vẹn lịch sử chấm thi.
5. **Contract-First / Schema-Driven giữa Frontend và Backend** (`docs/adr/0001-monorepo-va-hop-dong-experiment-spec.md`):
   - Dùng chung `/contracts/experiment-spec.schema.json` và sinh client từ OpenAPI 3.1 + chuẩn hóa phản hồi lỗi theo **RFC 7807 (`ProblemDetail`)**.

---

## 2. Bộ 8 câu hỏi phỏng vấn thường gặp (gắn với thiết kế dự án)

### Câu 1: Tại sao bạn chọn Modular Monolith thay vì Microservices cho dự án này?
- **Trả lời mẫu**: Quy mô đội ngũ nhỏ và các miền nghiệp vụ như giao bài (`assignment`), nộp bài (`submission`) và chấm điểm đòi hỏi tính nhất quán giao dịch tức thì (strong consistency). Microservices sẽ kéo theo chi phí vận hành nhiều container JVM, độ trễ mạng nội bộ, và bài toán giao dịch phân tán (Saga/Outbox). Modular Monolith (xem `ADR-0003`) giúp giữ ranh giới module cô lập ở tầng code nhờ `package-by-feature` và kiểm tra tự động bằng `Spring Modulith`, triển khai chỉ 1 tiến trình JVM nhẹ nhưng không bị suy thoái thành "Big Ball of Mud".

### Câu 2: `package-by-feature` khác gì `package-by-layer`? Nó giúp tận dụng Access Modifier của Java thế nào?
- **Trả lời mẫu**: `package-by-layer` gom tất cả controller vào `controllers/`, repository vào `repositories/`, buộc mọi `Repository` và `Entity` phải để `public` nên bất kỳ Service nào cũng gọi chéo tùy tiện được. Ngược lại, `package-by-feature` gom `ExperimentController`, `ExperimentService`, `ExperimentRepository`, `ExperimentEntity` chung vào package `vn.mathlab.experiment`. Khi đó ta có thể để `ExperimentRepository` và `ExperimentEntity` ở mức **`package-private` (mặc định, không ghi `public`)**, trình biên dịch `javac` sẽ chặn cứng không cho module `classroom` hay `submission` gọi tắt vào DB của `experiment`!

### Câu 3: Khi lưu `ExperimentSpec` dưới dạng `JSONB` trong PostgreSQL, ưu và nhược điểm so với tách thành nhiều bảng quan hệ là gì?
- **Trả lời mẫu**:
  - *Ưu điểm*: Đọc/ghi toàn bộ cấu hình một bài thí nghiệm (gồm `scene`, `constructionSteps[]`, `params[]`, 4 bước câu hỏi) chỉ trong **1 câu truy vấn duy nhất** không cần `JOIN` 10–15 bảng phụ; dễ hỗ trợ 5 loại engine có cấu trúc `scene` khác hẳn nhau; PostgreSQL `JSONB` lưu dạng nhị phân đã phân tích cú pháp và hỗ trợ cả GIN Index nếu cần tìm sâu bên trong.
  - *Nhược điểm*: PostgreSQL không tự kiểm tra kiểu các trường con trong JSONB chặt như cột thường. Do đó ở `ADR-0001`, ta khắc phục bằng cách validate payload qua `networknt json-schema-validator` ở tầng ứng dụng trước khi `save()`, và vẫn tách các trường hay `WHERE`/`ORDER BY` (`grade`, `engine`, `visibility`, `owner_id`) ra cột quan hệ riêng.

### Câu 4: Tại sao bảng `Assignment` phải nối khóa ngoại vào `ExperimentVersion` thay vì nối trực tiếp vào `Experiment`?
- **Trả lời mẫu**: Đây là bài toán kinh điển về **Temporal Data / Snapshot Isolation ở tầng nghiệp vụ** (`ADR-0004`). Nếu `Assignment` trỏ vào `Experiment`, khi giáo viên sửa câu hỏi hoặc đổi đáp án đúng của bài thí nghiệm sau khi đã có 20/40 học sinh nộp bài, 20 học sinh nộp sau sẽ làm đề khác và thang điểm/thống kê của cả đợt giao bài bị sai lệch. Trỏ vào bản ghi bất biến `ExperimentVersion` đảm bảo đề thi đã phát ra là bất biến.

### Câu 5: Tại sao trên bảng `Experiment` vẫn cần `@Version` (Optimistic Locking) dù đã có bảng `ExperimentVersion` chỉ thêm mới?
- **Trả lời mẫu**: `ExperimentVersion` là append-only, nhưng bảng cha `Experiment` vẫn có các trường khả biến như `title`, `visibility` và đặc biệt là con trỏ **`current_version_id`**. Nếu giáo viên mở 2 tab trình duyệt cùng lúc từ phiên bản `v1`, tab A lưu tạo ra `v2` (`current_version_id = v2`), rồi tab B (vẫn đang nhìn dữ liệu cũ thời điểm `v1`) bấm lưu tạo ra `v3` và ghi đè `current_version_id = v3`, thay đổi ở tab A sẽ bị "nuốt" âm thầm (**Lost Update**). Có `@Version`, Hibernate sinh câu lệnh `UPDATE experiments SET ..., version = 2 WHERE id = ? AND version = 1`; tab B cập nhật sau thấy `0 rows affected` sẽ ném `ObjectOptimisticLockingFailureException` (trả về HTTP `409 Conflict` qua `ProblemDetail`) để cảnh báo người dùng!

### Câu 6: Chuẩn RFC 7807 (`ProblemDetail`) trong Spring Boot 3 giải quyết vấn đề gì so với tự chế class `ErrorResponse`?
- **Trả lời mẫu**: Trước Spring 6 / Boot 3, mỗi dự án tự chế một JSON lỗi khác nhau (`{ code, msg }`, `{ error, message }`, ...). RFC 7807 (nay nâng cấp lên RFC 9457) là chuẩn IETF thống nhất định dạng `application/problem+json` gồm 5 trường chuẩn: `type` (URI định danh loại lỗi), `title`, `status`, `detail`, `instance`, và cho phép mở rộng thuộc tính tùy chỉnh qua `problemDetail.setProperty("errors", fieldErrors)`. Spring Framework 6 tích hợp sẵn `org.springframework.http.ProblemDetail` và `ResponseEntityExceptionHandler`, giúp client TypeScript xử lý mọi lỗi theo một cấu trúc duy nhất.

### Câu 7: Tại sao không trả thẳng JPA Entity từ `@RestController` mà phải qua Java `record` DTO và MapStruct?
- **Trả lời mẫu**: Có 4 lý do sống còn:
  1. **Bảo mật (Mass Assignment / Data Leak)**: Tránh vô tình serialize `passwordHash` của `User` hoặc đáp án chấm điểm ẩn trong đề thi.
  2. **Tránh `LazyInitializationException` và vòng lặp JSON vô tận** trên các quan hệ hai chiều.
  3. **Tách hợp đồng API khỏi lược đồ DB**: Đổi tên cột hoặc tách bảng bên trong không làm gãy Frontend.
  4. **Hiệu năng ánh xạ**: MapStruct sinh code Java thuần gọi getter/constructor lúc biên dịch (`compile-time`), hoàn toàn không dùng Reflection lúc chạy như `ModelMapper` hay `BeanUtils`, đồng thời tương thích hoàn hảo với `record` bất biến của Java 21.

### Câu 8: Virtual Threads (Project Loom) trong Java 21 giúp ích gì cho ứng dụng Spring Boot dùng JDBC + Redis, và khi nào nó KHÔNG giúp tăng tốc?
- **Trả lời mẫu**:
  - *Khi giúp ích lớn*: Với tác vụ nặng về **I/O chờ đợi** (gọi PostgreSQL qua JDBC, gọi Redis), khi một Virtual Thread gặp lệnh đọc socket bị chặn, JVM tự động *unmount* nó khỏi Carrier Platform Thread để Platform Thread phục vụ request khác, giúp chịu tải hàng nghìn kết nối đồng thời với mức tốn RAM rất thấp so với thread pool truyền thống.
  - *Khi KHÔNG tăng tốc*: Với tác vụ **thuần tính toán CPU (CPU-bound)** không có điểm chờ I/O, hoặc khi giữ khóa `synchronized` lâu trước Java 24 gây hiện tượng **thread pinning** (ghim cứng Carrier Thread), hoặc khi nút cổ chai thật sự nằm ở giới hạn số kết nối của HikariCP (`maximum-pool-size` thường chỉ 10–20 kết nối DB)!

---

## 3. Hai câu hỏi "Bẫy" (Trap Questions)

### Bẫy 1: "Bật `spring.threads.virtual.enabled=true` trong Spring Boot 3.2+ rồi thì ta nên tăng `spring.datasource.hikari.maximum-pool-size` lên 1.000 cho xứng với hàng nghìn Virtual Threads đúng không?"
- **Giải mã bẫy**: **Sai hoàn toàn!** Mỗi kết nối vật lý tới PostgreSQL là một tiến trình hệ điều hành riêng phía DB server, tốn hàng MB RAM và gây tranh chấp context-switch/lock nặng nề trong PostgreSQL nếu mở tới hàng trăm/nghìn kết nối. Virtual Threads giúp tầng Web không bị nghẽn thread khi chờ Redis, đọc file hoặc xếp hàng đợi mượn kết nối, còn `HikariCP pool size` vẫn phải giữ nhỏ gọn theo công thức thực nghiệm của PostgreSQL (thường từ `10` đến `30` tùy số nhân CPU của DB).

### Bẫy 2: "Trong Modular Monolith dùng `@TransactionalEventListener` để module `submission` sau khi lưu bài nộp xong thì phát sự kiện sang module `analytics` cập nhật bảng thống kê. Nếu hàm listener bên `analytics` dùng `@Transactional` mặc định thì chuyện gì xảy ra?"
- **Giải mã bẫy**: Cực kỳ dễ sập bẫy! Mặc định `@TransactionalEventListener` chạy ở pha **`AFTER_COMMIT`** – tức là giao dịch gốc đã commit xong nhưng tài nguyên đồng bộ giao dịch vẫn đang ở pha dọn dẹp. Nếu listener chỉ ghi `@Transactional` mặc định (`Propagation.REQUIRED`), Spring sẽ cố tham gia vào bối cảnh giao dịch cũ **đã commit rồi** và **KHÔNG mở giao dịch ghi mới**, khiến lệnh `INSERT/UPDATE` bên trong listener hoặc không được flush xuống DB hoặc ném lỗi! Muốn ghi DB trong `@TransactionalEventListener(phase = AFTER_COMMIT)`, bắt buộc phải khai báo **`@Transactional(propagation = Propagation.REQUIRES_NEW)`** (chúng ta sẽ trực tiếp thực hành và kiểm chứng bẫy này bằng code ở GĐ4/GĐ5!).

---

## 4. Bài tập tự suy ngẫm trước khi bước vào GĐ1 (Không kèm lời giải)

> **Đề bài**: Xem sơ đồ ER trong `ADR-0004`. Giả sử một lớp học có 45 học sinh, giáo viên giao một `Assignment` có hạn nộp `dueAt`. Nếu một học sinh bấm đúp chuột cực nhanh 2 lần vào nút **"Nộp bài"** (gửi 2 HTTP `POST /api/submissions` song song cách nhau 5ms), chuyện gì có thể xảy ra nếu tầng Service chỉ viết:
> ```java
> if (!submissionRepo.existsByAssignmentIdAndStudentId(assignmentId, studentId)) {
>     submissionRepo.save(newSubmission);
> }
> ```
> Hãy thiết kế giải pháp ở cả **tầng Database (Flyway V1)** và **tầng Backend Java/Spring** để đảm bảo quy tắc nghiệp vụ đối với lần nộp của học sinh mà không bao giờ sinh dữ liệu rác hoặc lỗi `500 Internal Server Error`!
