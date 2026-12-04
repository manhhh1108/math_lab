# Ôn phỏng vấn Java Backend – GĐ3: Quản lý bài thí nghiệm

Mọi ví dụ lấy từ module [`experiment`](../../backend/src/main/java/vn/mathlab/experiment/). Test tương ứng nằm ở [`ExperimentApiIT`](../../backend/src/test/java/vn/mathlab/experiment/ExperimentApiIT.java).

## 1. Khái niệm đã dùng

| Khái niệm | Ở đâu trong code |
|---|---|
| Khóa lạc quan `@Version` | [Experiment.java:57](../../backend/src/main/java/vn/mathlab/experiment/Experiment.java#L57) |
| Cột JSONB trong Hibernate | [ExperimentVersion.java:32](../../backend/src/main/java/vn/mathlab/experiment/ExperimentVersion.java#L32) |
| Phân quyền theo chủ sở hữu | [ExperimentSecurity.java:24](../../backend/src/main/java/vn/mathlab/experiment/ExperimentSecurity.java#L24) |
| Truy vấn động bằng `Specification` | [ExperimentService.java:70](../../backend/src/main/java/vn/mathlab/experiment/ExperimentService.java#L70) |
| Projection bằng record | [ExperimentVersionRepository.java:16](../../backend/src/main/java/vn/mathlab/experiment/ExperimentVersionRepository.java#L16) |
| Index một phần (partial index) | [V1__khoi_tao_luoc_do.sql:83](../../backend/src/main/resources/db/migration/V1__khoi_tao_luoc_do.sql#L83) |

## 2. Câu hỏi thường gặp

### Câu 1: Khóa lạc quan khác khóa bi quan thế nào? Vì sao ở đây chọn lạc quan?

Khóa bi quan (`SELECT ... FOR UPDATE`) giữ khóa từ lúc đọc, người khác phải chờ. Khóa lạc quan không khóa khi đọc; lúc ghi, Hibernate thêm `WHERE id = ? AND version = ?`, và nếu không có dòng nào được cập nhật thì báo lỗi.

Giáo viên mở bài ra sửa trong nhiều phút, không thể giữ khóa database lâu như vậy. Hai người cùng lưu một bài cũng hiếm, nên báo lỗi 409 cho người lưu sau là hợp lý. Khóa bi quan hợp hơn khi tranh chấp thường xuyên, ví dụ trừ tồn kho.

### Câu 2: Hai giao dịch cùng `UPDATE` một dòng ở mức READ COMMITTED thì chuyện gì xảy ra?

Giao dịch thứ hai chờ giao dịch thứ nhất commit, rồi PostgreSQL kiểm tra lại điều kiện `WHERE` trên dữ liệu mới. Lúc này `version` đã tăng nên không dòng nào khớp, Hibernate ném lỗi và [GlobalExceptionHandler.java:79](../../backend/src/main/java/vn/mathlab/common/GlobalExceptionHandler.java#L79) trả về 409.

### Câu 3: IDOR là gì? Dự án chặn bằng cách nào?

IDOR là lỗ hổng cho phép sửa dữ liệu của người khác chỉ bằng cách đổi id trên đường dẫn. Kiểm tra vai trò `TEACHER` là chưa đủ, vì giáo viên B cũng có vai trò đó. `@PreAuthorize("@experimentSecurity.canEdit(#id)")` gọi một bean để so chủ bài với người đang đăng nhập.

### Câu 4: Vì sao đọc bài riêng tư của người khác trả 404 chứ không phải 403?

403 xác nhận rằng bài có tồn tại. 404 không tiết lộ gì. Với thao tác sửa, bài không tồn tại và bài của người khác đều trả 403, nên cũng không phân biệt được.

### Câu 5: Vì sao lưu nội dung bài bằng JSONB nhưng `title`, `grade`, `engine` lại là cột riêng?

Nội dung bài thay đổi cấu trúc theo từng loại mô phỏng và luôn được đọc trọn gói, nên hợp với JSONB. Ba trường kia dùng để lọc và sắp xếp, nên cần cột thường để đánh index. Cái giá là dữ liệu bị lặp; `Experiment.describe()` là nơi duy nhất đồng bộ chúng.

### Câu 6: Projection giúp gì ở màn hình lịch sử phiên bản?

Truy vấn chỉ lấy số phiên bản, ghi chú và thời gian. Nếu lấy cả entity, mỗi dòng kéo theo toàn bộ cột `spec` dù màn hình không dùng.

### Câu 7: Khi nào dùng `Specification` thay vì `@Query`?

Khi bộ lọc là tùy chọn và kết hợp tự do. Viết bằng JPQL sẽ phải thêm `(:grade is null or ...)` cho từng điều kiện: khó đọc, và PostgreSQL có thể không suy ra được kiểu của tham số `null`. Truy vấn cố định thì `@Query` rõ ràng hơn.

### Câu 8: `@Transactional(readOnly = true)` có tác dụng gì?

Hibernate không cần so sánh entity để tìm thay đổi khi kết thúc giao dịch, và driver được báo rằng đây là giao dịch chỉ đọc. Nó không thay cho phân quyền.

### Câu 9: Vì sao test bằng Testcontainers thay vì H2?

H2 không có JSONB như PostgreSQL, và cách khóa dòng cũng khác. Test "4 yêu cầu lưu cùng lúc" chỉ có ý nghĩa trên đúng loại database sẽ dùng khi chạy thật.

## 3. Hai câu hỏi bẫy

### Bẫy 1: "Đã có `@Version` thì không cần client gửi `version` lên nữa, đúng không?"

Sai. Nếu tab A lưu xong rồi tab B mới lưu, yêu cầu của tab B đọc entity **mới** từ database, nên `@Version` khớp và ghi đè thay đổi của tab A. `@Version` chỉ bắt được hai giao dịch chồng lên nhau. Trường hợp còn lại phải so với `version` mà client giữ từ lúc mở bài, xem `revise()` ở [ExperimentService.java:182](../../backend/src/main/java/vn/mathlab/experiment/ExperimentService.java#L182).

### Bẫy 2: "Trong `ExperimentController`, `restore()` gọi `this.update(...)` thì `@PreAuthorize` của `update` có chạy không?"

Không. `@PreAuthorize` và `@Transactional` hoạt động qua proxy bọc ngoài bean. Gọi bằng `this` đi thẳng vào đối tượng gốc, bỏ qua proxy. Đó là lý do `RefreshTokenRevoker` ở GĐ2 phải là một bean riêng.

## 4. Lỗi cố tình: tự quan sát và sửa

1. Mở [ExperimentService.java:194](../../backend/src/main/java/vn/mathlab/experiment/ExperimentService.java#L194), đổi `saveAndFlush` thành `save`.
2. Bật Docker, đứng ở thư mục `backend/` và chạy:

   ```bash
   ./mvnw verify -Dtest=none -Dsurefire.failIfNoSpecifiedTests=false -Dit.test='ExperimentApiIT#haiYeuCau*'
   ```

3. Kết quả sẽ là `[200, 500, 500, 500]` thay vì `[200, 409, 409, 409]`. Trong log có lỗi `duplicate key value violates unique constraint`.
4. Trả lời: Hibernate gửi `INSERT` và `UPDATE` theo thứ tự nào khi flush? Vì sao thứ tự đó làm lỗi đổi từ 409 thành 500?
5. Sửa lại như cũ và chạy test để xác nhận.

## 5. Bài tập tự làm

Thư viện chung chưa hiện tên giáo viên soạn bài. Hãy thêm `ownerName` vào `ExperimentDtos.Summary` sao cho một trang 20 bài chỉ tốn **một** truy vấn phụ, không phải 20. Module `experiment` không được dùng trực tiếp `UserRepository`; `ModularityTests` phải vẫn đạt.
