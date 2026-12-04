# GĐ6 – Câu hỏi ban giám khảo có thể hỏi: Trình tạo bài và trình chiếu

## Câu 1: Thầy cô không biết lập trình thì tạo bài mới thế nào?

Thầy cô điền vào một mẫu: tiêu đề, chọn loại mô phỏng, rồi viết lời dẫn và câu hỏi cho bốn bước. Bên phải luôn có khung "Học sinh sẽ thấy thế này", sửa bên trái là bên phải đổi theo.

Thật ra mỗi bài chỉ là một **bản mô tả** bằng chữ (tiêu đề, loại mô phỏng, câu hỏi, đáp án), không phải một chương trình. Phần mềm đọc bản mô tả rồi dựng bài. Vì vậy soạn bài mới không cần viết thêm dòng code nào.

*Minh chứng:* [`ExperimentBuilder.tsx`](../../frontend/src/features/builder/ExperimentBuilder.tsx) và [`draft.ts`](../../frontend/src/features/builder/draft.ts).

## Câu 2: Nếu thầy cô điền sai thì sao?

Nút Lưu chỉ bật khi bài hợp lệ. Lỗi hiện ngay cạnh mẫu bằng tiếng Việt, ví dụ thiếu đáp án đúng. Máy chủ kiểm tra lại lần nữa bằng cùng một bộ luật, nên bài hỏng không thể lọt vào thư viện dù ai đó gửi thẳng lên máy chủ.

## Câu 3: Thầy cô kéo thanh trượt, làm sao 45 máy học sinh cùng đổi theo?

```mermaid
sequenceDiagram
    participant GV as Máy giáo viên
    participant MC as Máy chủ
    participant HS as 45 máy học sinh
    HS->>MC: Vào phòng bằng mã 6 ký tự
    GV->>MC: a = 3 (nhiều nhất 20 lần mỗi giây)
    MC->>HS: a = 3
    Note over HS: Mỗi máy tự vẽ lại hình
```

Máy giáo viên chỉ gửi **con số** của thanh trượt, không gửi hình ảnh. Mỗi máy học sinh tự vẽ lại hình từ con số đó. Một gói tin chỉ vài chục byte nên mạng yếu của trường vẫn chạy được.

Giống như cô giáo đọc "a bằng 3" và cả lớp tự vẽ vào vở, thay vì cô chụp ảnh bảng gửi cho từng em.

*Minh chứng:* [`usePresentation.ts`](../../frontend/src/features/presentation/usePresentation.ts).

## Câu 4: Kéo thanh trượt rất nhanh thì có làm nghẽn mạng không?

Không. Khi kéo, giá trị đổi hơn 60 lần mỗi giây, nhưng máy giáo viên chỉ gửi nhiều nhất 20 lần mỗi giây và luôn gửi giá trị **mới nhất**. Các giá trị ở giữa bị bỏ vì mắt không kịp thấy. Khi dừng tay, giá trị cuối cùng luôn được gửi, nên máy học sinh không bao giờ dừng ở số cũ.

*Minh chứng:* [`throttle.ts`](../../frontend/src/features/presentation/throttle.ts) và test của nó.

## Câu 5: Học sinh nghịch, bấm gửi liên tục để làm sập trang web thì sao?

Máy chủ đếm số yêu cầu của mỗi người trong từng phút. Quá ngưỡng thì trả lời "chờ một chút rồi thử lại" thay vì xử lý. Ngưỡng đăng nhập để rộng, vì cả phòng máy dùng chung một địa chỉ mạng và 45 em đăng nhập cùng lúc là chuyện bình thường.

Ngoài ra, học sinh trong phòng trình chiếu chỉ được **xem**: chỉ thầy cô mở phòng mới gửi được giá trị thanh trượt, và chỉ thầy cô của lớp mới theo dõi được ai vừa nộp bài.

*Minh chứng:* [`RateLimiter.java`](../../backend/src/main/java/vn/mathlab/common/RateLimiter.java) và [`StompAuthInterceptor.java`](../../backend/src/main/java/vn/mathlab/realtime/StompAuthInterceptor.java).
