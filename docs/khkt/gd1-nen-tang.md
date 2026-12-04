# GĐ1 – Câu hỏi ban giám khảo có thể hỏi: Nền tảng

## Câu 1: Một "bài thí nghiệm" trong máy tính thật ra là gì?

Là một **bản mô tả** bằng chữ: tiêu đề, lớp, loại mô phỏng, các thanh trượt, và bốn bước với câu hỏi của từng bước. Phần mềm đọc bản mô tả rồi dựng thành bài. Giống như công thức nấu ăn: công thức không phải món ăn, nhưng ai có bếp cũng nấu ra đúng món đó.

Nhờ vậy thêm bài mới không cần sửa phần mềm, và thầy cô soạn được bài bằng cách điền mẫu.

*Minh chứng:* một bản mô tả thật ở [`linear-function-spec.json`](../../contracts/examples/linear-function-spec.json).

## Câu 2: Vì sao phải đi đúng bốn bước, không cho nhảy cóc?

```mermaid
flowchart LR
    A[1. Dự đoán] -->|đã chọn một dự đoán| B[2. Thử nghiệm]
    B -->|đã thao tác đủ| C[3. Quan sát]
    C -->|đã trả lời| D[4. Kết luận]
```

Giữa hai bước có một **cổng**. Cổng sau bước Dự đoán chỉ hỏi "em đã đoán chưa", không hỏi đoán đúng hay sai. Cổng sau bước Thử nghiệm đếm xem em đã thật sự kéo thử chưa. Nếu không có cổng, học sinh sẽ bỏ qua phần suy nghĩ và đi thẳng tới đáp án.

*Minh chứng:* [`gate.ts`](../../frontend/src/core/runner/gate.ts) và test của nó.

## Câu 3: Làm sao trình duyệt và máy chủ không hiểu sai ý nhau về một bài?

Luật của bản mô tả chỉ viết **một lần**, ở phía trình duyệt. Một lệnh tự động chép luật đó thành file chung trong thư mục `contracts/`, và máy chủ kiểm tra bài bằng chính file này. Nếu ai sửa luật mà quên chép lại, bước kiểm tra tự động trên GitHub sẽ báo đỏ.

## Câu 4: Em gõ 3,5 hay 3.5 hay 7/2 thì máy có hiểu không?

Có, cả ba đều được hiểu là 3,5. Học sinh Việt Nam viết dấu phẩy thập phân, còn máy tính quen dấu chấm, nên chúng em tự viết bộ đọc số. Bộ đọc này có ở cả trình duyệt lẫn máy chủ, và hai bên dùng chung một bảng ví dụ để chắc chắn chấm giống nhau.

*Minh chứng:* [`numeric.ts`](../../frontend/src/core/grading/numeric.ts) và [`numeric-answers.json`](../../contracts/examples/numeric-answers.json).

## Câu 5: Kéo thanh trượt liên tục, sao trang không bị giật?

Mỗi con số của bài (ví dụ hệ số a) nằm trong một "hộp" biết báo tin. Khi số đổi, hộp chỉ báo cho những phần đã đăng ký nghe: hình vẽ lại, còn câu hỏi và tiêu đề đứng yên. Nếu cả trang vẽ lại 60 lần mỗi giây thì máy yếu sẽ giật.

*Minh chứng:* [`Property.ts`](../../frontend/src/core/state/Property.ts).
