# ADR-0004: Mô hình Lưu trữ Dữ liệu (JSONB & Phiên bản bất biến), Bảo mật JWT, Redis Cache và Realtime WebSocket

- **Trạng thái**: Đã chấp thuận, có **bổ sung ngày 2026-12-03** ở mục 4 (triển khai ở GĐ2)
- **Ngày**: 2026-12-02
- **Nguồn học hỏi**:
  - `geogebra/geogebra` (`Construction.java`): Lưu kịch bản dựng hình độc lập phiên làm việc.
  - `mathigon/studio` (`blank.ts#L61`): Nguyên tắc không để lộ đáp án chấm điểm cho client khi làm bài kiểm tra.

---

## 1. Bối cảnh & Vấn đề

1. **Bài toán sửa đề khi đang giao bài**: Giáo viên tạo bài thí nghiệm $E$ và giao cho lớp 8A làm bài về nhà. Tối hôm đó giáo viên vào sửa lại câu hỏi hoặc thêm một thanh trượt mới trong bài $E$. Nếu ghi đè trực tiếp cột `spec` trên bảng `experiments`, các học sinh nộp trước và nộp sau sẽ bị chấm trên hai đề khác nhau, làm hỏng dữ liệu thống kê!
2. **Bài toán đa hình cấu trúc đề**: Cấu trúc `scene` của bài Đồ thị 2D khác hoàn toàn với Hình không gian 3D hay Thống kê. Nếu tách thành 30 bảng quan hệ nhỏ (EAV) sẽ gây truy vấn cực chậm và phức tạp hóa ORM.
3. **Bài toán chia sẻ nhanh, chịu tải phòng máy & trình chiếu đồng bộ**: Cả phòng máy 40 máy cùng chung 1 địa chỉ IP NAT của trường truy cập một lúc (cần thiết kế rate-limit khéo léo để không chặn nhầm IP trường!), mở bài công khai nhiều lần và đồng bộ tham số thời gian thực khi giáo viên giảng bài.

---

## 2. Quyết định

### 2.1. Tách `Experiment` (Metadata khả biến có `@Version`) và `ExperimentVersion` (Bản chụp `JSONB` bất biến)
- Bảng `experiments` lưu các thuộc tính hay lọc/tìm kiếm ở dạng cột quan hệ chuẩn có đánh Index (`owner_id`, `title`, `grade`, `curriculum_ref`, `engine`, `visibility`, `current_version_id`, `forked_from_id`, và `version BIGINT` cho **Optimistic Locking `@Version`** chống hai tab cùng ghi đè).
- Bảng `experiment_versions` chỉ thêm mới (**append-only / immutable**), lưu cột `spec JSONB` (`@JdbcTypeCode(SqlTypes.JSON)` trong Hibernate 6).
- Bảng `assignments` trỏ khóa ngoại vào **`experiment_version_id`** (chứ không trỏ vào `experiment_id`!): đảm bảo mọi học sinh trong một đợt giao bài luôn làm và được chấm trên **cùng một phiên bản đề bất biến**, bất kể sau đó giáo viên sửa bài gốc hay khôi phục phiên bản cũ!
- Khi giáo viên bấm **Fork**, hệ thống tạo bản ghi `Experiment` mới thuộc quyền sở hữu giáo viên đó (`forked_from_id` trỏ về bài gốc để giữ nguồn gốc tri thức) và sao chép phiên bản hiện hành sang `ExperimentVersion` đầu tiên của bài mới.

```mermaid
erDiagram
    USERS ||--o{ CLASSROOMS : "dạy (teacher_id)"
    USERS ||--o{ ENROLLMENTS : "tham gia"
    CLASSROOMS ||--o{ ENROLLMENTS : "có học sinh"
    USERS ||--o{ EXPERIMENTS : "sở hữu (owner_id)"
    EXPERIMENTS ||--o{ EXPERIMENT_VERSIONS : "lịch sử phiên bản"
    EXPERIMENTS ||--o{ SHARE_LINKS : "chia sẻ qua token"
    CLASSROOMS ||--o{ ASSIGNMENTS : "được giao"
    EXPERIMENT_VERSIONS ||--o{ ASSIGNMENTS : "cố định đề (experiment_version_id)"
    ASSIGNMENTS ||--o{ SUBMISSIONS : "nộp bài"
    USERS ||--o{ SUBMISSIONS : "làm bài (student_id)"
```

### 2.2. Bảo mật Xác thực & Phân quyền theo Vai trò + Quyền sở hữu
- **JWT Access Token** (ngắn hạn, ví dụ 15 phút, stateless chứa `userId`, `email`, `role`) + **Refresh Token** (dài hạn 7 ngày, lưu hash/trạng thái thu hồi trên Redis hoặc bảng DB để hỗ trợ **Refresh Token Rotation** và **Logout thực sự**).
- 3 vai trò: `TEACHER`, `STUDENT`, `ADMIN`.
- Kết hợp phân quyền cấp phương thức `@PreAuthorize` với Spring Bean kiểm tra quyền sở hữu tài nguyên (ví dụ `@PreAuthorize("@experimentSecurity.canEdit(#id, authentication)")`), ngăn chặn triệt để lỗ hổng IDOR (người dùng A đoán UUID sửa bài riêng tư của người dùng B).
- Khi học sinh tải đề qua `Assignment`, tầng Service lọc bỏ trường đáp án chấm điểm nhạy cảm (`expectedAnswer`) khỏi DTO trả về trước khi chấm thật trên server lúc nộp `Submission`.

### 2.3. Chiến lược Redis: Cache-Aside & Rate Limiting thân thiện mạng trường học
- **Cache-Aside**: Cache chi tiết các bài thí nghiệm `PUBLIC` và `ShareLink` trên Redis với TTL hợp lý; xóa cache (`@CacheEvict`) khi chủ sở hữu cập nhật bài hoặc đổi `visibility`.
- **Rate Limiting**: Giới hạn theo `userId` đối với API đã đăng nhập và theo `IP + endpoint` với ngưỡng đủ rộng cho NAT phòng máy trường học đối với `/api/auth/login` và `/api/share/{token}`.

### 2.4. Trình chiếu đồng bộ qua WebSocket STOMP (`/ws`)
- Sử dụng Spring WebSocket + STOMP broker:
  - Kênh `/topic/presentations/{sessionCode}`: chỉ `TEACHER` chủ phòng mới có quyền gửi gói cập nhật tham số (được throttle ~15–20 gói/giây ở phía gửi kèm nội suy mượt ở phía nhận để băng thông cực nhỏ); máy học sinh chỉ có quyền subscribe.
  - Kênh `/topic/assignments/{assignmentId}/stats`: đẩy thông báo số bài vừa nộp theo thời gian thực lên màn hình theo dõi của giáo viên.

---

## 3. Hệ quả

- **Ưu điểm**: Giải quyết triệt để xung đột sửa đề khi đã giao bài; tận dụng thế mạnh lai ghép Quan hệ + Tài liệu (`JSONB`) của PostgreSQL 16; bao phủ trọn vẹn các chủ đề trọng tâm phỏng vấn Java Backend (ACID, Optimistic Locking, Lazy/N+1, JWT rotation, Cache-aside, WebSocket bảo mật).
- **Nhược điểm**: Khi nâng cấp cấu trúc `ExperimentSpec` ở các phiên bản tương lai cần giữ tương thích ngược (thêm trường optional có giá trị mặc định hoặc có trường `schemaVersion: 1` ngay từ GĐ1).

---

## 4. Bổ sung ngày 2026-12-03 — Chốt chi tiết xác thực ở GĐ2

### 4.1. Refresh token lưu ở **bảng cơ sở dữ liệu**, không ở Redis

Bản ADR gốc để ngỏ "Redis hoặc bảng DB". Chọn bảng `refresh_tokens` (Flyway V2) vì ba lý do:

1. Redis khởi động lại là toàn bộ phiên đăng nhập của cả trường bị văng.
2. Giữ được dấu vết kiểm toán: ai đăng nhập từ thiết bị nào, lúc nào.
3. Có cột `replaced_by_id` tạo thành **chuỗi xoay vòng**, nhờ đó phát hiện được token bị đánh cắp.

Cột `token_hash` lưu SHA-256 của token (`VARCHAR(64)`, **không** phải `CHAR` vì PostgreSQL đệm dấu cách cho `CHAR` làm hỏng phép so khớp). Lộ cơ sở dữ liệu cũng không ai mạo danh đăng nhập được.

### 4.2. Access token là JWT, refresh token là chuỗi **mờ** (opaque)

Access token HS256 sống 15 phút, ký bằng `NimbusJwtEncoder` của Spring Security (không tự ghép thư viện JWT riêng, để `@PreAuthorize` và chuỗi filter hoạt động nguyên bản).

Refresh token **không** phải JWT mà là 32 byte ngẫu nhiên. Lý do: JWT tự chứng thực nên không thể thu hồi trước hạn, còn yêu cầu nghiệp vụ là "đăng xuất phải thật sự đăng xuất".

### 4.3. Phát hiện tái sử dụng token: hai cái bẫy đã sập khi chạy thật

**Bẫy 1 — giao dịch cuốn ngược phần thu hồi.** Khi phát hiện một token đã xoay vòng bị trình lại, hệ thống thu hồi mọi phiên của người dùng đó rồi ném lỗi 401. Nhưng ngoại lệ runtime làm Spring cuốn ngược (rollback) cả giao dịch đang chạy, **xoá luôn lệnh thu hồi vừa thực hiện**. Hệ thống "phát hiện trộm" rồi tự xoá bằng chứng. Khắc phục: tách `RefreshTokenRevoker` với `@Transactional(propagation = REQUIRES_NEW)`. Không được gộp phương thức này vào cùng bean, vì gọi nội bộ sẽ đi tắt qua proxy của Spring.

**Bẫy 2 — client tự làm mình bị đăng xuất.** Cơ chế này biến việc client gọi `/api/auth/refresh` **song song** thành một cuộc tấn công giả: yêu cầu đầu xoay vòng thành công, các yêu cầu sau trình lại token cũ và bị coi là trộm. Vì vậy client bắt buộc phải gộp các lần làm mới đồng thời thành một (single-flight) — xem `frontend/src/features/auth/apiClient.ts`.

### 4.4. Phía client: access token trong bộ nhớ, refresh token trong `localStorage`

Đây là đánh đổi có ý thức, **chưa phải phương án cuối**:

| | Chọn ở GĐ2 | Vì sao | Hạn chế |
|---|---|---|---|
| Access token | Biến trong bộ nhớ | Đóng tab là mất, không ghi ra đĩa | Tải lại trang phải làm mới |
| Refresh token | `localStorage` | Học sinh tải lại trang không phải đăng nhập lại | JavaScript đọc được nên **không chống được XSS** |

Phương án an toàn hơn là Backend trả refresh token trong cookie `HttpOnly; Secure; SameSite=Strict`. Việc này xếp vào **GĐ6** cùng rate limiting vì phải sửa cả hợp đồng API. Trong lúc chờ, cơ chế xoay vòng + phát hiện tái sử dụng ở trên hạn chế thiệt hại: một token bị đánh cắp chỉ dùng được đúng một lần, sau đó cả chuỗi phiên bị cắt và chủ tài khoản bị đăng xuất — một tín hiệu nhìn thấy được.

### 4.5. Lỗi 401/403 cũng phải là `ProblemDetail`

Hai mã này phát sinh ở hai nơi khác nhau và **cần hai cách xử lý khác nhau**:

- Trong chuỗi filter của Spring Security (chưa tới controller): xử lý bằng `AuthenticationEntryPoint` / `AccessDeniedHandler` — xem `ProblemDetailSecurityHandler`.
- Từ `@PreAuthorize` (đã vào controller): `@RestControllerAdvice` bắt. Thiếu nhánh này thì lỗi rơi vào bộ xử lý catch-all và trả **500**, khiến Frontend tưởng máy chủ hỏng. Đây là lỗi đã thực sự xảy ra và được một bài test lát cắt phát hiện.

---

## 5. Bổ sung ngày 2026-12-04 — Cache theo phiên bản ở GĐ5

Mục 2.3 dự định cache cả bài rồi xóa bằng `@CacheEvict` khi bài thay đổi. Khi triển khai, dự án chỉ cache **nội dung phiên bản**, với khóa là id phiên bản:

- Phiên bản không bao giờ bị sửa, nên không cần xóa cache và không có dữ liệu cũ.
- Quyền xem không nằm trong cache. Đổi bài sang riêng tư có tác dụng ngay.
- Redis hỏng thì đọc thẳng PostgreSQL, chờ tối đa 300 ms.

Cái giá: mỗi lần mở bài vẫn cần truy vấn PostgreSQL để kiểm tra quyền.

---

## 5. Bổ sung ngày 2026-12-04 — Những gì chỉ lộ ra khi dựng trình chiếu thật (GĐ6)

Mục 2.4 mô tả đúng kiến trúc, nhưng thiếu bốn chi tiết mà không chạy thử hai trình duyệt thì không thấy được.

### 5.1. Bắt tay WebSocket phải đi qua được tầng HTTP

Trình duyệt **không cho đặt header khi mở WebSocket**, nên access token chỉ có thể nằm trong khung STOMP `CONNECT`. Nhưng chuỗi filter của Spring Security xét yêu cầu nâng cấp giao thức như mọi yêu cầu HTTP khác và trả **401 trước khi** khung `CONNECT` kịp gửi đi. Vì vậy `/ws` phải nằm trong danh sách đường dẫn công khai, còn việc xác thực do `StompAuthInterceptor` đảm nhiệm ở khung `CONNECT`: token sai hoặc thiếu thì kết nối bị từ chối trước khi gửi/nhận được gì.

### 5.2. Kiểm tra nguồn (Origin) phải cấu hình được

Spring mặc định chỉ cho WebSocket cùng nguồn, và so theo nguồn mà **máy chủ** nhìn thấy. Điều đó hỏng ở cả hai môi trường:

| | Trình duyệt gửi Origin | Máy chủ tự thấy mình là | Kết quả |
|---|---|---|---|
| Khi dev | `http://localhost:5173` | `localhost:8080` | 403 |
| Sau nginx | tên miền của trường | `localhost:8080` | 403 |

Do đó có `mathlab.realtime.allowed-origins`, và khi triển khai thật **bắt buộc** đặt `MATHLAB_ALLOWED_ORIGINS`.

### 5.3. Proxy cũng phải chuyển tiếp WebSocket

Cả proxy của Vite (khi dev) lẫn nginx (khi chạy thật) đều cần khai báo riêng cho `/ws`: Vite cần `ws: true`, nginx cần chuyển tiếp hai header `Upgrade` và `Connection`. Thiếu, thì mọi thứ khác đúng hết mà cả lớp vẫn không nhận được gì.

### 5.4. Gói cuối quan trọng hơn tần suất

Mục 2.4 nói "throttle ~15–20 gói/giây". Chi tiết không được bỏ: bộ tiết lưu phải **luôn gửi giá trị cuối cùng**. Cắt bớt theo kiểu thông thường sẽ đánh rơi đúng gói ở vị trí giáo viên dừng tay, và cả lớp đứng ở một con số khác với màn hình trên bảng — lỗi mà người xem nhận ra ngay lập tức.

### 5.5. Giới hạn tốc độ: thứ tự trong chuỗi filter là bản chất

Mọi bean kiểu `Filter` đều được Spring Boot tự gắn vào chuỗi servlet, vốn chạy **trước** Spring Security. Bộ đếm khi đó thấy `SecurityContext` rỗng nên mọi yêu cầu đều trông như của khách, và hạn mức theo tài khoản chết lặng. Vì vậy phải tắt đăng ký tự động và đặt bộ lọc ngay sau bước giải mã JWT.

---

## Bổ sung ngày 2026-12-04 — Kênh báo bài nộp ở GĐ6

Mục 2.4 dự định kênh `/topic/assignments/{assignmentId}/stats` mang theo số bài đã nộp. Khi triển khai, kênh đổi thành `/topic/assignments/{assignmentId}/submissions` và chỉ mang tín hiệu "có bài mới":

- Bộ đếm trong bộ nhớ về 0 mỗi khi máy chủ khởi động lại, nên lệch với database. Trình duyệt giáo viên nhận tín hiệu rồi tải lại số liệu từ `/api/analytics`.
- Broker đơn giản không kiểm tra quyền khi `SUBSCRIBE`. `StompAuthInterceptor` tự kiểm tra: chỉ giáo viên của lớp được nghe kênh này.
- Trình duyệt gom các tín hiệu đến trong một giây thành một lần tải lại, để cuối giờ cả lớp nộp dồn dập không gây hàng chục lượt tải.
