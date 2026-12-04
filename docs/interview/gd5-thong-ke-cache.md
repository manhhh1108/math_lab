# Ôn phỏng vấn Java Backend – GĐ5: N+1, cache-aside, index

Ví dụ lấy từ module [`analytics`](../../backend/src/main/java/vn/mathlab/analytics/) và lớp [`VersionStore`](../../backend/src/main/java/vn/mathlab/experiment/VersionStore.java).

## 1. Khái niệm đã dùng

| Khái niệm | Ở đâu trong code |
|---|---|
| Gom nhiều yêu cầu thành một (N+1) | [AnalyticsRepository.java:24](../../backend/src/main/java/vn/mathlab/analytics/AnalyticsRepository.java#L24) |
| Đọc từng phần tử trong mảng JSONB | [AnalyticsRepository.java:44](../../backend/src/main/java/vn/mathlab/analytics/AnalyticsRepository.java#L44) |
| Tìm "ai chưa có" bằng `NOT EXISTS` | [AnalyticsRepository.java:56](../../backend/src/main/java/vn/mathlab/analytics/AnalyticsRepository.java#L56) |
| Cache-aside | [VersionStore.java:39](../../backend/src/main/java/vn/mathlab/experiment/VersionStore.java#L39) |
| Redis hỏng thì đọc database | [VersionStore.java:50](../../backend/src/main/java/vn/mathlab/experiment/VersionStore.java#L50) |
| Index cho khóa ngoại | [V3__dai_so_va_index.sql:8](../../backend/src/main/resources/db/migration/V3__dai_so_va_index.sql#L8) |

## 2. Câu hỏi thường gặp

### Câu 1: N+1 của dự án nằm ở đâu?

Nằm ở **trình duyệt**, không ở Hibernate. Trang lớp học lấy danh sách bài đã giao, rồi với mỗi bài lại gọi `/api/submissions` một lần. Lớp có 5 bài thì trang gửi 7 yêu cầu. Nay `summarize()` trả số liệu của mọi bài trong một truy vấn, nên trang chỉ gửi 3 yêu cầu dù lớp có bao nhiêu bài.

### Câu 2: Sao không dùng `fetch join` hay `@EntityGraph`?

Hai cách đó chữa N+1 do **quan hệ giữa entity** được tải lười. Entity của dự án không có quan hệ JPA, chỉ giữ id, nên không có gì để fetch. Ở đây cần vài con số chứ không cần entity, nên dùng truy vấn gộp trả thẳng về DTO.

### Câu 3: Cache-aside hoạt động thế nào?

Ứng dụng hỏi Redis trước. Không có thì đọc PostgreSQL, chép kết quả sang Redis rồi trả về. Redis không tự biết gì về database.

### Câu 4: Khó nhất của cache là dữ liệu cũ. Dự án xóa cache khi nào?

Không cần xóa. Khóa cache là id của **phiên bản**, mà phiên bản không bao giờ bị sửa. Giáo viên sửa bài thì tạo phiên bản mới, có id mới và khóa mới. Hạn 6 giờ chỉ để Redis không đầy dần.

### Câu 5: Bài đang công khai, đã vào cache, rồi chuyển thành riêng tư. Người khác còn xem được không?

Không. Cache chỉ giữ nội dung. Quyền xem được kiểm tra với PostgreSQL ở mọi yêu cầu. Test `docLanHaiLayTuRedisNhungVanKiemTraQuyen` kiểm chứng điều này.

### Câu 6: Redis ngừng hoạt động thì sao?

Bài vẫn mở được vì `VersionStore` bắt lỗi rồi đọc PostgreSQL. Đo thật trên máy cá nhân: mỗi lần mở bài mất thêm khoảng 0,3 giây, đúng bằng `timeout: 300ms`. Mặc định của Lettuce là 60 giây, khi đó web coi như treo.

### Câu 7: PostgreSQL có tự tạo index cho khóa ngoại không?

Không. Nó chỉ tự tạo cho khóa chính và `UNIQUE`. Thiếu index ở cột khóa ngoại thì mỗi lần xóa dòng cha, database phải quét cả bảng con để tìm dòng còn trỏ tới.

### Câu 8: Sao không tạo index cho mọi cột?

Mỗi lần `INSERT` hoặc `UPDATE` phải cập nhật thêm index, và index chiếm bộ nhớ. Với bảng nhỏ, PostgreSQL thường bỏ qua index và quét thẳng. Muốn biết index có được dùng không thì chạy `EXPLAIN ANALYZE`.

### Câu 9: `analytics` đọc thẳng bảng của module khác, có phá ranh giới module không?

Đây là ngoại lệ có chủ đích, ghi trong ADR-0003: module này **chỉ đọc**. Đổi lại, khi đổi tên cột thì trình biên dịch không báo lỗi, phải dựa vào test tích hợp.

## 3. Hai câu hỏi bẫy

### Bẫy 1: "Gắn `@Cacheable` vào hàm rồi gọi từ một hàm khác trong cùng lớp thì có cache không?"

Không. `@Cacheable` chạy nhờ proxy bọc ngoài bean. Gọi `this.ham()` đi thẳng vào đối tượng thật, không qua proxy. `@Transactional` và `@PreAuthorize` cũng vậy. Dự án gọi Redis trực tiếp trong một lớp riêng nên không gặp bẫy này.

### Bẫy 2: "Thêm `WHERE s.score >= 5` vào truy vấn `LEFT JOIN submissions s` thì bài chưa ai nộp còn hiện không?"

Không. Bài chưa ai nộp có `s.score` là `NULL`, và `NULL >= 5` không đúng, nên dòng đó bị loại. `LEFT JOIN` trở thành `INNER JOIN`. Điều kiện phải đặt trong `ON` hoặc trong `count(*) FILTER (WHERE ...)`.

## 4. Lỗi cố tình: tự quan sát và sửa

1. Mở [AnalyticsRepository.java:27](../../backend/src/main/java/vn/mathlab/analytics/AnalyticsRepository.java#L27), đổi `count(s.id)` thành `count(*)`.
2. Bật Docker, đứng ở thư mục `backend/` và chạy:

   ```bash
   ./mvnw verify -Dtest=none -Dsurefire.failIfNoSpecifiedTests=false -Dit.test='ClassroomFlowIT#thongKeCaLop*'
   ```

3. Test báo `expected: 0 but was: 1`: bài chưa ai nộp lại được tính là có 1 em nộp.
4. Trả lời: `LEFT JOIN` trả về mấy dòng cho bài chưa ai nộp? Trong dòng đó `s.id` có giá trị gì?
5. Sửa lại như cũ và chạy test để xác nhận.

## 5. Bài tập tự làm

Khi một bài vừa hết hạn trong cache, 45 học sinh cùng mở bài thì cả 45 yêu cầu đều đọc PostgreSQL (**cache stampede**). Hãy sửa `VersionStore` để chỉ một yêu cầu đọc database, các yêu cầu còn lại chờ kết quả đó. Viết test chứng minh `findById` chỉ được gọi một lần. Nếu yêu cầu đầu tiên bị lỗi thì các yêu cầu đang chờ không được treo.
