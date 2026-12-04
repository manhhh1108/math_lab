# GĐ4 – Câu hỏi ban giám khảo có thể hỏi: Hình không gian và lớp học

## Câu 1: Làm sao máy "mở" được một chiếc hộp thành hình phẳng?

Chúng em coi mỗi cạnh chung giữa hai mặt là một **bản lề**, giống bản lề cửa. Mỗi mặt chỉ cần biết nó dính vào mặt nào. Khi trải hình, từng mặt quay quanh bản lề của mình cho tới khi nằm phẳng với mặt mà nó dính vào.

```mermaid
graph TD
    T[Mặt trước, đứng yên] --> P[Mặt phải]
    T --> L[Mặt trái]
    P --> S[Mặt sau]
    T --> D1[Đáy trên]
    T --> D2[Đáy dưới]
```

Mặt sau dính vào mặt phải, nên khi mặt phải quay thì mặt sau đi theo. Điều này giống cánh tay: vai quay thì bàn tay cũng di chuyển.

*Minh chứng:* hàm `unfold` trong [`solid.ts`](../../frontend/src/core/solid/solid.ts).

## Câu 2: Hình trụ có mặt cong, sao cũng dùng bản lề được?

Máy thay đường tròn bằng đa giác đều 64 cạnh, nên mặt cong trở thành 64 dải hẹp nối nhau. Mắt thường không thấy khác biệt: chu vi chỉ lệch khoảng 0,04%.

Diện tích và thể tích trên màn hình **không** tính từ đa giác này. Chúng được tính bằng công thức trong sách giáo khoa.

## Câu 3: Sao hình cầu không có nút trải hình?

Vì không thể trải phẳng mặt cầu mà không làm rách hoặc méo. Bản đồ thế giới bị méo ở gần hai cực cũng vì lý do này. Chúng em để hình cầu giữ nguyên, không vẽ một hình trải sai.

## Câu 4: Học sinh có thể mở mã trang web để xem đáp án không?

Với đề tải từ máy chủ thì không. Máy chủ xóa đáp án trước khi gửi đề cho học sinh, và tự chấm khi nhận bài.

Có một trường hợp chúng em chưa xử lý: các **bài mẫu** có sẵn trong trang web để luyện tập mà không cần mạng, nên đáp án của chúng nằm trong trình duyệt. Vì vậy, khi cần lấy điểm, giáo viên nên giao bài tự soạn hoặc đã đổi số liệu.

## Câu 5: Sao dự đoán sai mà không bị trừ điểm?

Nếu bị trừ điểm, học sinh sẽ đi tìm đáp án trước rồi mới "dự đoán". Khi đó thầy cô không biết các em thật sự nghĩ gì. Vì vậy máy ghi lại dự đoán nhưng chỉ tính điểm hai bước Quan sát và Kết luận. Câu tự luận do thầy cô chấm.

*Minh chứng:* test "chấm tự động và không trừ điểm dự đoán sai" trong [`ClassroomFlowIT`](../../backend/src/test/java/vn/mathlab/submission/ClassroomFlowIT.java).
