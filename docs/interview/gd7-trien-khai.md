# Ôn phỏng vấn Java Backend – GĐ7: Cấu hình và triển khai

Ví dụ lấy từ [`ProductionGuard`](../../backend/src/main/java/vn/mathlab/common/ProductionGuard.java), [`docker-compose.prod.yml`](../../docker-compose.prod.yml), [`nginx.conf`](../../frontend/nginx.conf) và [hướng dẫn triển khai](../trien-khai.md).

## 1. Khái niệm đã dùng

| Khái niệm | Ở đâu trong code |
|---|---|
| Dừng ngay lúc khởi động khi cấu hình sai (fail fast) | [ProductionGuard.java:21](../../backend/src/main/java/vn/mathlab/common/ProductionGuard.java#L21) |
| Cấu hình từ biến môi trường, có giá trị mặc định | [application.yml:75](../../backend/src/main/resources/application.yml#L75) |
| Địa chỉ client khi đứng sau proxy | [RateLimitFilter.java:90](../../backend/src/main/java/vn/mathlab/common/RateLimitFilter.java#L90) |
| Chỉ một cổng vào, dịch vụ khác nằm trong mạng riêng | [docker-compose.prod.yml](../../docker-compose.prod.yml) |
| Sao lưu và thử khôi phục | [backup.sh](../../deploy/backup.sh) |

## 2. Câu hỏi thường gặp

### Câu 1: Vì sao cấu hình đặt trong biến môi trường chứ không viết vào code?

Cùng một bản build chạy được ở nhiều nơi, và bí mật không nằm trong kho mã nguồn. `application.yml` dùng cú pháp `${TÊN_BIẾN:mặc-định}`.

### Câu 2: Giá trị mặc định tiện như vậy thì nguy hiểm ở đâu?

Khoá JWT mặc định nằm công khai trên GitHub. Quên đổi khi đưa lên mạng thì ai cũng tự ký được token giáo viên. `ProductionGuard` biến sự quên đó thành lỗi khởi động, và nêu mọi biến còn sai trong một lần.

### Câu 3: Vì sao dừng lúc khởi động thay vì ghi cảnh báo vào log?

Cảnh báo trong log không ai đọc. Ứng dụng không chạy thì chắc chắn có người xử lý, và xử lý trước khi có dữ liệu thật.

### Câu 4: Spring đổi `MATHLAB_JWT_SECRET` thành thuộc tính nào?

Ở đây không đổi tự động: `application.yml` tham chiếu thẳng tên biến. Spring cũng có "relaxed binding" đổi `MATHLAB_AUTH_JWT_SECRET` thành `mathlab.auth.jwt-secret`, nhưng chỉ theo chiều từ biến môi trường sang thuộc tính.

### Câu 5: Backend đứng sau nginx thì `request.getRemoteAddr()` trả về gì?

Địa chỉ của nginx, không phải của người dùng. Địa chỉ thật phải do proxy ghi vào header `X-Forwarded-For`.

### Câu 6: Tin `X-Forwarded-For` có nguy hiểm không?

Có, nếu proxy chỉ **nối thêm** vào header client gửi tới: client tự đặt phần tử đầu tiên được, và đổi nó ở mỗi yêu cầu để né bộ đếm theo IP. Dự án từng cấu hình như vậy. Nay nginx **ghi đè** header bằng địa chỉ nó tự xác định, và chỉ tin header đến từ Caddy trong mạng Docker. Thử thật: 75 lần đăng nhập sai với 75 địa chỉ giả vẫn bị chặn từ lần thứ 59.

### Câu 7: Vì sao database không mở cổng ra ngoài?

Mỗi cổng mở là một chỗ có thể bị tấn công. Chỉ backend cần nói chuyện với database, và hai bên đã ở chung mạng riêng của Docker.

### Câu 8: Có file sao lưu rồi thì yên tâm chưa?

Chưa. Bản sao lưu chỉ đáng tin khi đã thử khôi phục. Ở đây đã thử: sao lưu, xoá sạch bảng `users`, khôi phục, đếm lại đủ số dòng.

### Câu 9: Health check dùng để làm gì trong Docker Compose?

`depends_on` với `condition: service_healthy` bắt backend chờ PostgreSQL sẵn sàng nhận kết nối, không chỉ chờ container bật lên. Redis bị loại khỏi health của backend, vì mất Redis thì trang vẫn chạy.

## 3. Hai câu hỏi bẫy

### Bẫy 1: "Container PostgreSQL đã chạy với mật khẩu cũ. Đổi `POSTGRES_PASSWORD` rồi khởi động lại thì mật khẩu có đổi không?"

Không. Biến này chỉ được dùng khi khởi tạo thư mục dữ liệu lần đầu. Volume đã có dữ liệu thì nó bị bỏ qua, và backend với mật khẩu mới sẽ không đăng nhập được. Phải đổi bằng `ALTER USER` trong database.

### Bẫy 2: "Đã có rate limit theo IP thì chống được dò mật khẩu chưa?"

Chưa đủ. Kẻ tấn công dùng nhiều IP, còn cả một trường lại chung một IP nên ngưỡng phải để rộng. Cần thêm giới hạn theo tài khoản và mật khẩu đủ mạnh. Dự án mới có giới hạn theo IP cho đăng nhập.

## 4. Lỗi cố tình: tự quan sát và sửa

1. Mở [ProductionGuard.java:22](../../backend/src/main/java/vn/mathlab/common/ProductionGuard.java#L22) và đổi `"mathlab.production"` thành `"MATHLAB_PRODUCTION"`.
2. Đứng ở thư mục `backend/` và chạy (không cần Docker):

   ```bash
   ./mvnw test -Dtest=ProductionGuardTests
   ```

3. Test `chayThatVoiGiaTriMacDinhThiTuChoiKhoiDongVaNeuDuMoiLoi` báo `Expecting code to raise a throwable`: chốt chặn không bao giờ kích hoạt nữa, và ứng dụng vẫn khởi động bình thường.
4. Trả lời: thuộc tính `mathlab.production` lấy giá trị từ đâu? Vì sao một chốt an toàn hỏng theo kiểu "im lặng cho qua" lại nguy hiểm hơn hỏng theo kiểu "chặn nhầm"?
5. Sửa lại như cũ và chạy test để xác nhận.

## 5. Bài tập tự làm

Hiện chỉ chạy được một bản backend. Hãy liệt kê mọi thứ đang nằm trong bộ nhớ của tiến trình (gợi ý: phiên trình chiếu, broker WebSocket) và nêu cách chuyển từng thứ để chạy được hai bản sau một bộ cân bằng tải. Thứ nào đã sẵn sàng vì vốn nằm ở PostgreSQL hoặc Redis?
