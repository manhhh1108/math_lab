# Ôn phỏng vấn Java Backend – GĐ1: Nền tảng

Ví dụ lấy từ module [`common`](../../backend/src/main/java/vn/mathlab/common/), cấu hình [`application.yml`](../../backend/src/main/resources/application.yml) và các file migration trong [`db/migration`](../../backend/src/main/resources/db/migration/).

## 1. Khái niệm đã dùng

| Khái niệm | Ở đâu trong code |
|---|---|
| Flyway quản lý lược đồ, Hibernate chỉ kiểm tra | [application.yml:22](../../backend/src/main/resources/application.yml#L22) |
| Lỗi trả về dạng `ProblemDetail` (RFC 7807) | [GlobalExceptionHandler.java:35](../../backend/src/main/java/vn/mathlab/common/GlobalExceptionHandler.java#L35) |
| Kiểm tra JSON bằng JSON Schema | [ExperimentSpecValidator.java:72](../../backend/src/main/java/vn/mathlab/experiment/ExperimentSpecValidator.java#L72) |
| Ranh giới module của Spring Modulith | [package-info.java:18](../../backend/src/main/java/vn/mathlab/realtime/package-info.java#L18) |
| Luồng ảo (virtual threads) | [application.yml:8](../../backend/src/main/resources/application.yml#L8) |

## 2. Câu hỏi thường gặp

### Câu 1: Vì sao `ddl-auto` là `validate` chứ không phải `update`?

`update` để Hibernate tự sửa bảng theo entity: không ai xem lại câu lệnh, không xoá được cột cũ, và mỗi môi trường có thể ra một lược đồ khác. Với Flyway, mỗi thay đổi là một file SQL có số thứ tự, được xem lại và chạy đúng một lần. `validate` khiến ứng dụng dừng lúc khởi động nếu entity và bảng lệch nhau.

### Câu 2: Sửa một file migration đã chạy thì sao?

Flyway lưu mã băm của từng file trong bảng `flyway_schema_history`. Sửa file cũ làm mã băm lệch và ứng dụng không khởi động. Muốn đổi thì viết file mới với số lớn hơn.

### Câu 3: `ProblemDetail` giải quyết vấn đề gì?

Mọi lỗi có cùng một hình dạng: `type`, `title`, `status`, `detail`, và ở đây thêm `errors` theo từng trường. Trình duyệt chỉ cần một đoạn code đọc lỗi cho mọi API.

### Câu 4: `@RestControllerAdvice` hoạt động thế nào?

Nó bắt ngoại lệ ném ra từ mọi controller và đổi thành câu trả lời HTTP. Lỗi xảy ra **trước** controller, ví dụ trong chuỗi filter bảo mật, thì nó không thấy; vì vậy 401 và 403 có lớp xử lý riêng là `ProblemDetailSecurityHandler`.

### Câu 5: Modular monolith khác microservices ở đâu?

Vẫn là một ứng dụng, một database, một lần triển khai. Khác monolith thường ở chỗ ranh giới giữa các module được **kiểm tra bằng test**: module chỉ được gọi những module đã khai báo. Được ranh giới rõ mà không phải trả giá vận hành của hệ phân tán.

### Câu 6: Ai chặn một module gọi vào bên trong module khác?

Hai lớp. Trình biên dịch: phần lớn class là package-private. `ModularityTests`: đọc `allowedDependencies` trong `package-info.java` và báo đỏ khi có phụ thuộc chưa khai báo hoặc phụ thuộc vòng.

### Câu 7: Luồng ảo khác luồng thường thế nào?

Luồng thường gắn với một luồng của hệ điều hành, tốn khoảng 1 MB bộ nhớ, nên chỉ có vài trăm. Luồng ảo do JVM quản lý; khi chờ database hay mạng, nó nhả luồng thật cho việc khác. Hợp với ứng dụng phần lớn thời gian là chờ I/O.

### Câu 8: Có luồng ảo rồi thì bỏ được connection pool không?

Không. Luồng ảo rẻ, nhưng kết nối database thì không: PostgreSQL chỉ nhận một số kết nối nhất định. Pool vẫn là thứ giới hạn. Ở đây `maximum-pool-size` là 10.

### Câu 9: Vì sao kiểm tra `ExperimentSpec` bằng JSON Schema mà không dùng Bean Validation?

Cấu trúc bài thay đổi theo loại mô phỏng và được định nghĩa ở phía trình duyệt bằng Zod. Sinh JSON Schema từ đó thì luật chỉ viết một lần. Viết lại bằng annotation Java sẽ có hai bản luật dễ lệch nhau.

## 3. Hai câu hỏi bẫy

### Bẫy 1: "`@Transactional(readOnly = true)` có ngăn được lệnh ghi không?"

Không chắc. Nó là gợi ý: Hibernate bỏ qua dirty checking, driver có thể chọn bản sao chỉ đọc. Với PostgreSQL, Spring đặt giao dịch ở chế độ read-only nên lệnh ghi sẽ lỗi, nhưng đừng coi đó là cơ chế phân quyền.

### Bẫy 2: "Class là `public` thì module khác dùng được, đúng không?"

Về mặt Java thì được, nhưng `ModularityTests` vẫn báo đỏ nếu module đó không nằm trong `allowedDependencies`. `public` là điều kiện cần, không phải điều kiện đủ.

## 4. Lỗi cố tình: tự quan sát và sửa

1. Mở [package-info.java:18](../../backend/src/main/java/vn/mathlab/realtime/package-info.java#L18) và xoá `"assignment"` khỏi `allowedDependencies`.
2. Đứng ở thư mục `backend/` và chạy (không cần Docker):

   ```bash
   ./mvnw test -Dtest=ModularityTests
   ```

3. Test báo: `Module 'realtime' depends on module 'assignment' via ...StompAuthInterceptor -> ...AssignmentAccess. Allowed targets: common, auth, submission, experiment.`
4. Trả lời: code vẫn biên dịch được, vậy thứ gì đã phát hiện ra lỗi? Vì sao nên có danh sách cho phép thay vì để module nào cũng gọi được module nào?
5. Sửa lại như cũ và chạy test để xác nhận.

## 5. Bài tập tự làm

Thêm cột `school_name` (tên trường, không bắt buộc, tối đa 120 ký tự) cho bảng `users`. Viết migration mới, sửa entity và DTO đăng ký. Chạy `./mvnw verify` để chắc `validate` không báo lệch. Sau đó thử sửa nội dung file `V1` một ký tự và quan sát ứng dụng khởi động.
