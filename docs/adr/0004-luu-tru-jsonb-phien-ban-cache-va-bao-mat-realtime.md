# ADR-0004: Mô hình Lưu trữ Dữ liệu (JSONB & Phiên bản bất biến), Bảo mật JWT, Redis Cache và Realtime WebSocket

- **Trạng thái**: Đề xuất (Chờ duyệt ở cuối GĐ0)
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
