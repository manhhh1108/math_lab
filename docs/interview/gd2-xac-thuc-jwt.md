# Ôn phỏng vấn Java Backend – GĐ2: Xác thực và phân quyền

Ví dụ lấy từ module [`auth`](../../backend/src/main/java/vn/mathlab/auth/). Test nằm ở [`RefreshTokenServiceTests`](../../backend/src/test/java/vn/mathlab/auth/RefreshTokenServiceTests.java) và [`ApiSecurityTests`](../../backend/src/test/java/vn/mathlab/experiment/ApiSecurityTests.java).

## 1. Khái niệm đã dùng

| Khái niệm | Ở đâu trong code |
|---|---|
| Chuỗi filter bảo mật | [SecurityConfig.java:75](../../backend/src/main/java/vn/mathlab/auth/SecurityConfig.java#L75) |
| Không dùng session phía máy chủ | [SecurityConfig.java:81](../../backend/src/main/java/vn/mathlab/auth/SecurityConfig.java#L81) |
| Xoay vòng refresh token | [RefreshTokenService.java:81](../../backend/src/main/java/vn/mathlab/auth/RefreshTokenService.java#L81) |
| Phát hiện token bị dùng lại | [RefreshTokenService.java:90](../../backend/src/main/java/vn/mathlab/auth/RefreshTokenService.java#L90) |
| Giao dịch riêng bằng `REQUIRES_NEW` | [RefreshTokenRevoker.java:38](../../backend/src/main/java/vn/mathlab/auth/RefreshTokenRevoker.java#L38) |
| Băm mật khẩu bằng BCrypt | [PasswordConfig.java:5](../../backend/src/main/java/vn/mathlab/common/PasswordConfig.java#L5) |
| Phân quyền theo phương thức | [ExperimentController.java:71](../../backend/src/main/java/vn/mathlab/experiment/ExperimentController.java#L71) |
| Độ dài tối thiểu của khoá HS256 | [AuthProperties.java:20](../../backend/src/main/java/vn/mathlab/auth/AuthProperties.java#L20) |

## 2. Câu hỏi thường gặp

### Câu 1: Xác thực và phân quyền khác nhau thế nào?

Xác thực trả lời "bạn là ai", phân quyền trả lời "bạn được làm gì". Sai xác thực trả 401, sai phân quyền trả 403.

### Câu 2: JWT gồm những gì, và máy chủ tin nó vì đâu?

Ba phần: header, payload (người dùng, vai trò, hạn dùng) và chữ ký. Máy chủ tính lại chữ ký bằng khoá bí mật; khớp thì nội dung chưa bị sửa. Payload chỉ được mã hoá Base64, ai cũng đọc được, nên không đặt thông tin bí mật vào đó.

### Câu 3: Vì sao access token chỉ sống 15 phút?

JWT không thu hồi được trước hạn: máy chủ không lưu nó nên không có gì để xoá. Hạn ngắn giới hạn thời gian kẻ trộm dùng được token.

### Câu 4: Refresh token ở đây có phải JWT không?

Không. Nó là 32 byte ngẫu nhiên, và database chỉ lưu mã băm SHA-256 của nó. Nhờ lưu ở database nên thu hồi được, tức là đăng xuất thật sự.

### Câu 5: Xoay vòng refresh token là gì?

Mỗi lần đổi access token mới, refresh token cũ bị đánh dấu thu hồi và một cái mới được cấp. Một refresh token chỉ dùng được đúng một lần.

### Câu 6: Phát hiện token bị đánh cắp bằng cách nào?

Nếu một token **đã thu hồi** được trình lại, nghĩa là có hai bên cùng giữ nó. Máy chủ không biết bên nào là chủ thật, nên thu hồi mọi phiên của tài khoản và bắt đăng nhập lại.

### Câu 7: Vì sao băm mật khẩu bằng BCrypt mà băm refresh token bằng SHA-256?

Mật khẩu do người đặt nên dễ đoán; BCrypt chậm có chủ đích và có muối để chống dò. Refresh token là 256 bit ngẫu nhiên, không dò nổi, nên chỉ cần một hàm băm nhanh để tra cứu.

### Câu 8: `@PreAuthorize` chạy lúc nào?

Trước khi vào phương thức, nhờ một proxy bọc ngoài bean. Biểu thức có thể gọi bean khác, ví dụ `@experimentSecurity.canEdit(#id)`, nên kiểm tra được cả quyền sở hữu chứ không chỉ vai trò.

### Câu 9: API không dùng cookie thì có cần chống CSRF không?

CSRF lợi dụng việc trình duyệt tự gửi cookie. Ở đây token nằm trong header `Authorization` do JavaScript gắn vào, trình duyệt không tự gửi, nên tắt CSRF là đúng. Nếu sau này chuyển refresh token sang cookie thì phải xem lại.

## 3. Hai câu hỏi bẫy

### Bẫy 1: "Trong `rotate()`, thu hồi mọi phiên rồi ném lỗi 401. Có gì sai nếu việc thu hồi nằm chung giao dịch?"

Ngoại lệ runtime làm cả giao dịch rollback, kể cả lệnh thu hồi vừa chạy. Hệ thống phát hiện trộm rồi tự xoá việc mình vừa làm. Vì vậy thu hồi chạy trong `RefreshTokenRevoker` với `REQUIRES_NEW`. Nó phải là một bean **khác**: gọi phương thức trong cùng class không đi qua proxy nên `REQUIRES_NEW` không có tác dụng.

### Bẫy 2: "Trình duyệt gửi ba yêu cầu cùng lúc khi access token vừa hết hạn. Chuyện gì xảy ra?"

Nếu cả ba cùng gọi `/refresh` với một refresh token: yêu cầu đầu thành công, hai yêu cầu sau trình lại token đã thu hồi và bị coi là trộm, người dùng bị đăng xuất khắp nơi. Vì vậy client phải gộp các lần làm mới đồng thời thành một, xem `frontend/src/features/auth/apiClient.ts`.

## 4. Lỗi cố tình: tự quan sát và sửa

1. Mở [RefreshTokenService.java:90](../../backend/src/main/java/vn/mathlab/auth/RefreshTokenService.java#L90) và thay `revoker.revokeAllActiveNow(current.getUserId(), now)` bằng `0`.
2. Đứng ở thư mục `backend/` và chạy (không cần Docker):

   ```bash
   ./mvnw test -Dtest=RefreshTokenServiceTests
   ```

3. Test `taiSuDungTokenDaThuHoiThiCatSachMoiPhienCuaNguoiDo` báo `Wanted but not invoked`. Tám test còn lại vẫn xanh, và người dùng thật không thấy gì khác.
4. Trả lời: với lỗi này, kẻ trộm còn làm được gì và nạn nhân có biết không? Vì sao lỗi bảo mật loại này chỉ test mới bắt được?
5. Sửa lại như cũ và chạy test để xác nhận.

## 5. Bài tập tự làm

Chuyển refresh token từ `localStorage` sang cookie `HttpOnly; Secure; SameSite=Strict`. Liệt kê mọi chỗ phải sửa ở cả hai phía. Sau khi chuyển, API `/api/auth/refresh` có cần chống CSRF không, và `SameSite=Strict` đã đủ chưa? Viết test chứng minh JavaScript không còn đọc được refresh token.
