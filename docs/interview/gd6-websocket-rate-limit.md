# Ôn phỏng vấn Java Backend – GĐ6: WebSocket, sự kiện, rate limit, CI

Ví dụ lấy từ module [`realtime`](../../backend/src/main/java/vn/mathlab/realtime/) và hai lớp `RateLimiter`, `RateLimitFilter` trong [`common`](../../backend/src/main/java/vn/mathlab/common/).

## 1. Khái niệm đã dùng

| Khái niệm | Ở đâu trong code |
|---|---|
| Xác thực một lần ở khung STOMP `CONNECT` | [StompAuthInterceptor.java:65](../../backend/src/main/java/vn/mathlab/realtime/StompAuthInterceptor.java#L65) |
| Kiểm tra quyền ở khung `SUBSCRIBE` | [StompAuthInterceptor.java:69](../../backend/src/main/java/vn/mathlab/realtime/StompAuthInterceptor.java#L69) |
| Chỉ chủ phòng được gửi tham số | [PresentationController.java:110](../../backend/src/main/java/vn/mathlab/realtime/PresentationController.java#L110) |
| Broker trong bộ nhớ, client không gửi thẳng vào `/topic` | [WebSocketConfig.java:53](../../backend/src/main/java/vn/mathlab/realtime/WebSocketConfig.java#L53) |
| Phát sự kiện trong giao dịch | [SubmissionService.java:72](../../backend/src/main/java/vn/mathlab/submission/SubmissionService.java#L72) |
| Nghe sự kiện sau khi commit, chạy bất đồng bộ | [SubmissionStatsBroadcaster.java:35](../../backend/src/main/java/vn/mathlab/realtime/SubmissionStatsBroadcaster.java#L35) |
| Rate limit cửa sổ cố định trên Redis | [RateLimiter.java:41](../../backend/src/main/java/vn/mathlab/common/RateLimiter.java#L41) |
| Trả 429 kèm `Retry-After` | [RateLimitFilter.java:109](../../backend/src/main/java/vn/mathlab/common/RateLimitFilter.java#L109) |
| Khôi phục bằng cách tạo phiên bản mới | [ExperimentService.java:122](../../backend/src/main/java/vn/mathlab/experiment/ExperimentService.java#L122) |
| CI chạy cả test tích hợp | [ci.yml](../../.github/workflows/ci.yml) |

## 2. Câu hỏi thường gặp

### Câu 1: WebSocket khác HTTP ở điểm nào?

HTTP: client hỏi, máy chủ trả lời, xong. WebSocket: sau một lần bắt tay, hai bên giữ kết nối mở và bên nào cũng chủ động gửi được. Trình chiếu cần máy chủ đẩy dữ liệu xuống học sinh ngay khi giáo viên kéo thanh trượt, nên dùng WebSocket.

### Câu 2: STOMP để làm gì khi đã có WebSocket?

WebSocket chỉ chuyển các gói chữ, không có khái niệm "kênh" hay "đăng ký". STOMP thêm các lệnh `CONNECT`, `SUBSCRIBE`, `SEND` và địa chỉ đích, giống như HTTP thêm phương thức và đường dẫn lên trên TCP.

### Câu 3: Access token gửi ở đâu khi mở WebSocket?

Trong header của khung STOMP `CONNECT`. Trình duyệt không cho JavaScript đặt header HTTP lúc bắt tay WebSocket. Interceptor giải mã token một lần rồi gắn người dùng vào phiên; các khung sau dùng lại danh tính đó.

### Câu 4: Đã đăng nhập thì nghe được mọi kênh sao?

Mặc định là có: broker đơn giản của Spring không kiểm tra quyền khi `SUBSCRIBE`. Dự án tự kiểm tra trong interceptor: kênh bài nộp của một bài đã giao chỉ dành cho giáo viên của lớp đó. Đã thử trên trình duyệt thật: học sinh đăng ký kênh này thì nhận khung `ERROR`.

### Câu 5: Vì sao kiểm tra quyền trong interceptor phải tự đặt `SecurityContext`?

`AssignmentAccess` đọc người dùng từ `SecurityContextHolder`, vốn gắn với luồng xử lý yêu cầu HTTP. Luồng xử lý tin nhắn WebSocket không có sẵn context đó. Interceptor đặt context, kiểm tra, rồi xoá trong `finally` để luồng dùng lại không mang danh tính của người trước.

### Câu 6: Học sinh nộp bài thì giáo viên biết ngay bằng cách nào?

`SubmissionService` phát `SubmissionCreatedEvent`. Module `realtime` nghe sự kiện và gửi một tin "có bài mới" xuống kênh của bài đó. Trình duyệt giáo viên nhận tin rồi tải lại số liệu từ `/api/analytics`. Module `submission` không biết WebSocket tồn tại.

### Câu 7: `@ApplicationModuleListener` khác `@EventListener` thế nào?

`@EventListener` chạy ngay trong giao dịch đang mở, cùng luồng. `@ApplicationModuleListener` chạy **sau khi commit**, trên luồng khác, trong giao dịch riêng. Nhờ vậy không bao giờ báo "có bài mới" cho một bài nộp bị rollback, và WebSocket chậm không làm chậm việc nộp bài.

### Câu 8: Vì sao tin nhắn không mang theo số bài đã nộp?

Bản đầu có đếm trong bộ nhớ, nhưng bộ đếm về 0 mỗi khi máy chủ khởi động lại nên lệch với database. Tin nhắn giờ chỉ là tín hiệu; con số luôn lấy từ database. Cái giá là thêm một lượt tải, nên trình duyệt gom các tin đến trong một giây thành một lần tải lại.

### Câu 9: Rate limit của dự án đếm thế nào?

Mỗi khoá Redis là (nhóm, đối tượng, số thứ tự của phút hiện tại). Mỗi yêu cầu `INCR` khoá đó; lần đầu thì đặt hạn sống bằng độ dài cửa sổ để Redis tự xoá. Vượt ngưỡng thì trả 429 kèm `Retry-After`. Đăng nhập đếm theo IP với ngưỡng rộng, vì cả phòng máy của trường đi chung một IP.

### Câu 10: Khôi phục phiên bản cũ có ghi đè lịch sử không?

Không. `restore()` chép nội dung phiên bản cũ thành một phiên bản **mới**. Lớp đã được giao phiên bản nào vẫn giữ phiên bản đó, và lần khôi phục cũng nằm trong lịch sử.

## 3. Hai câu hỏi bẫy

### Bẫy 1: "Cửa sổ cố định 60 lần mỗi phút thì chắc chắn không ai gọi quá 60 lần trong 60 giây bất kỳ, đúng không?"

Sai. Gọi 60 lần ở giây 59 của phút này và 60 lần ở giây 0 của phút sau là 120 lần trong 2 giây, mà cả hai cửa sổ đều hợp lệ. Muốn chặt hơn phải dùng cửa sổ trượt hoặc token bucket. Dự án chấp nhận điểm yếu này để thuật toán đủ đơn giản cho học sinh giải thích.

### Bẫy 2: "`INCR` rồi `EXPIRE` là hai lệnh. Có gì sai nếu máy chủ chết giữa hai lệnh?"

Khoá tồn tại mãi mà không có hạn sống. Ở đây hậu quả nhỏ, vì tên khoá chứa số thứ tự cửa sổ nên phút sau dùng khoá khác; khoá cũ chỉ tốn một ít bộ nhớ. Nếu tên khoá không chứa cửa sổ, người dùng đó sẽ bị chặn vĩnh viễn. Cách làm chắc chắn là gộp hai lệnh trong một Lua script.

## 4. Lỗi cố tình: tự quan sát và sửa

1. Mở [StompAuthInterceptor.java:69](../../backend/src/main/java/vn/mathlab/realtime/StompAuthInterceptor.java#L69) và xoá cả nhánh `else if (StompCommand.SUBSCRIBE...) { ... }`.
2. Đứng ở thư mục `backend/` và chạy (không cần Docker):

   ```bash
   ./mvnw test -Dtest=StompAuthInterceptorTests
   ```

3. Test `nguoiKhacKhongNgheDuocKenhBaiNop` báo `Expecting code to raise a throwable`. Ba test còn lại vẫn xanh, kể cả test đăng nhập.
4. Trả lời: xác thực (authentication) và phân quyền (authorization) khác nhau thế nào? Lúc này một học sinh đã đăng nhập biết được điều gì về lớp khác?
5. Sửa lại như cũ và chạy test để xác nhận.

## 5. Bài tập tự làm

Phiên trình chiếu đang lưu trong `ConcurrentHashMap` ([PresentationRegistry.java:34](../../backend/src/main/java/vn/mathlab/realtime/PresentationRegistry.java#L34)), nên chỉ đúng khi có một máy chủ. Hãy thiết kế lại để chạy được hai máy chủ sau một bộ cân bằng tải: giáo viên nối vào máy A, học sinh nối vào máy B vẫn phải thấy thanh trượt chuyển động. Nêu rõ phiên lưu ở đâu, tin nhắn đi đường nào, và điều gì xảy ra khi Redis ngừng.
