# Ôn phỏng vấn Java Backend – GĐ4: Lớp học, giao bài, nộp bài

Ví dụ lấy từ ba module [`classroom`](../../backend/src/main/java/vn/mathlab/classroom/), [`assignment`](../../backend/src/main/java/vn/mathlab/assignment/) và [`submission`](../../backend/src/main/java/vn/mathlab/submission/). Test nằm ở [`ClassroomFlowIT`](../../backend/src/test/java/vn/mathlab/submission/ClassroomFlowIT.java).

## 1. Khái niệm đã dùng

| Khái niệm | Ở đâu trong code |
|---|---|
| Một giao dịch cho cả kiểm tra, chấm và lưu | [SubmissionService.java:55](../../backend/src/main/java/vn/mathlab/submission/SubmissionService.java#L55) |
| Chống nộp trùng bằng ràng buộc `UNIQUE` | [V1__khoi_tao_luoc_do.sql:154](../../backend/src/main/resources/db/migration/V1__khoi_tao_luoc_do.sql#L154) |
| `INSERT ... ON CONFLICT DO NOTHING` | [ClassroomRepository.java:42](../../backend/src/main/java/vn/mathlab/classroom/ClassroomRepository.java#L42) |
| Tự phát hiện thay đổi (dirty checking) | [SubmissionService.java:93](../../backend/src/main/java/vn/mathlab/submission/SubmissionService.java#L93) |
| Đếm ngay trong truy vấn để tránh N+1 | [ClassroomRepository.java:25](../../backend/src/main/java/vn/mathlab/classroom/ClassroomRepository.java#L25) |
| Cổng giữa các module | [AssignmentAccess.java:33](../../backend/src/main/java/vn/mathlab/assignment/AssignmentAccess.java#L33) |

## 2. Câu hỏi thường gặp

### Câu 1: `@Transactional` ở `submit()` bảo đảm điều gì?

Mọi lệnh ghi trong hàm cùng thành công hoặc cùng bị hủy. Bài làm và điểm nằm trên cùng một dòng, nên không thể có bài đã lưu mà thiếu kết quả chấm.

### Câu 2: Học sinh bấm "Nộp bài" hai lần thật nhanh thì sao?

Ràng buộc `UNIQUE (assignment_id, student_id)` chỉ cho một dòng được ghi. Yêu cầu còn lại nhận lỗi 409. Test `bamNopNhieuLanCungLucChiGhiMotBai` gửi 4 yêu cầu cùng lúc để kiểm chứng.

### Câu 3: Sao không `SELECT` xem đã nộp chưa rồi mới `INSERT`?

Hai yêu cầu song song có thể cùng `SELECT`, cùng thấy "chưa nộp", rồi cùng `INSERT`. Đây là lỗi **check-then-act**. Chỉ database mới nhìn thấy cả hai giao dịch, nên ràng buộc phải đặt ở đó.

### Câu 4: Mặc định `@Transactional` rollback khi nào?

Khi ném `RuntimeException` hoặc `Error`. Checked exception **không** gây rollback, trừ khi khai báo `rollbackFor`. `ApiException` của dự án là `RuntimeException`.

### Câu 5: Hàm `score()` không gọi `save()`, sao điểm vẫn được lưu?

Entity vừa đọc lên đang ở trạng thái *managed*. Khi commit, Hibernate so nó với bản chụp lúc đọc và tự gửi `UPDATE`. Nếu bỏ `@Transactional`, entity không còn được quản lý và thay đổi sẽ mất.

### Câu 6: N+1 là gì? Danh sách lớp tránh nó thế nào?

Một truy vấn lấy N lớp, rồi N truy vấn nữa để đếm học sinh từng lớp. `findTaughtBy` đếm ngay trong câu truy vấn đầu tiên.

### Câu 7: Giáo viên sửa bài sau khi đã giao thì đề của lớp có đổi không?

Không. `Assignment` trỏ tới một **phiên bản** của bài, không trỏ tới bài. Phiên bản không bao giờ bị sửa, nên em nộp trước và em nộp sau được chấm theo cùng một đề.

### Câu 8: Vì sao module `submission` không dùng thẳng `AssignmentRepository`?

Repository là package-private, nên module khác không nhìn thấy. `submission` gọi `AssignmentAccess`, nơi luôn kiểm tra học sinh có thuộc lớp hay không. `ModularityTests` sẽ báo đỏ nếu các module phụ thuộc vòng tròn.

### Câu 9: Vì sao chấm điểm ở máy chủ dù trình duyệt cũng chấm được?

Dữ liệu từ trình duyệt có thể bị sửa. Máy chủ chỉ nhận **câu trả lời**, không nhận điểm. Đề gửi cho học sinh đã bị bỏ trường `expectedAnswer`.

### Câu 10: Giáo viên cấp lại mật khẩu thì sao học sinh bị đăng xuất, khi module `user` không được gọi sang `auth`?

`UserService.resetManagedPassword()` đổi chuỗi băm rồi phát `PasswordResetEvent`. `PasswordResetListener` bên module `auth` nghe sự kiện và thu hồi mọi refresh token của em đó. Chiều phụ thuộc giữ nguyên: `auth` biết `user`, còn `user` không biết `auth`. `ModularityTests` kiểm điều này.

Listener dùng `@EventListener` thường, chạy ngay trong cùng giao dịch, chứ không dùng `@ApplicationModuleListener` (chạy sau khi giao dịch đã commit). Nếu thu hồi chạy sau thì giữa hai bước có một khoảng hở: mật khẩu đã đổi mà phiên cũ vẫn làm mới được. Còn nếu thu hồi lỗi, cả lần đổi mật khẩu bị hủy theo.

Access token (JWT) đã phát vẫn dùng được tới khi hết hạn sau vài phút, vì máy chủ không lưu trạng thái của nó. Muốn chặn ngay thì phải có danh sách token bị cấm, và đổi lại mỗi yêu cầu phải tra thêm một lần.

### Câu 11: Vì sao giáo viên chỉ cấp lại được mật khẩu cho tài khoản do chính mình tạo?

Cột `created_by` ghi người tạo. Tài khoản học sinh tự đăng ký bằng email thuộc về em đó. Nếu giáo viên nào có em trong lớp cũng đổi được mật khẩu, thì chỉ cần tạo một lớp và xin mã vào lớp là chiếm được tài khoản. Máy chủ kiểm tra ở `UserService`, không dựa vào việc giao diện ẩn nút. Test `khongCapLaiDuocTaiKhoanKhongDoMinhTao` kiểm cả trường hợp giáo viên lớp khác, tài khoản tự đăng ký, và học sinh không ở trong lớp.

## 3. Hai câu hỏi bẫy

### Bẫy 1: "Trong `submit()` đã bắt `DataIntegrityViolationException`. Vậy trong `catch` có thể đọc bài cũ lên rồi trả về cho học sinh không?"

Không, nếu vẫn ở trong giao dịch đó. Với PostgreSQL, một câu lệnh lỗi làm hỏng cả giao dịch; mọi lệnh sau đó nhận lỗi `current transaction is aborted`. Phải đọc trong giao dịch mới, hoặc dùng `ON CONFLICT DO NOTHING` như lúc vào lớp để không phát sinh lỗi.

### Bẫy 2: "Projection dạng interface chỉ là interface bình thường, thêm hàm `default` trả về DTO nội bộ thì có sao không?"

Dự án từng gặp đúng lỗi này. `SummaryRow` có hàm `default` trả về một record package-private. Code biên dịch được, unit test vẫn đạt, nhưng khi chạy thì báo `IllegalAccessError`. Spring tạo proxy ở một package khác, nên proxy không truy cập được record đó. Cách sửa là chuyển đổi ở service, xem [ClassroomService.java:62](../../backend/src/main/java/vn/mathlab/classroom/ClassroomService.java#L62).

## 4. Lỗi cố tình: tự quan sát và sửa

1. Mở [SubmissionService.java:67](../../backend/src/main/java/vn/mathlab/submission/SubmissionService.java#L67), đổi `saveAndFlush` thành `save`.
2. Bật Docker, đứng ở thư mục `backend/` và chạy:

   ```bash
   ./mvnw verify -Dtest=none -Dsurefire.failIfNoSpecifiedTests=false -Dit.test='ClassroomFlowIT#bamNop*'
   ```

3. Kết quả là `[201, 500, 500, 500]` thay vì `[201, 409, 409, 409]`.
4. Trả lời: lệnh `INSERT` được gửi vào lúc nào? Lúc đó khối `try/catch` còn tác dụng không?
5. Sửa lại như cũ và chạy test để xác nhận.

## 5. Bài tập tự làm

Cột `status` đã cho phép giá trị `RETURNED`. Hãy thêm chức năng "Trả bài": giáo viên trả bài thì học sinh được nộp lại **một** lần, và bài nộp mới thay bài cũ. Hai yêu cầu nộp lại cùng lúc vẫn chỉ được ghi một lần. Không được bỏ ràng buộc `UNIQUE`.
