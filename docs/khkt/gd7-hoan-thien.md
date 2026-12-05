# GĐ7 – Câu hỏi ban giám khảo có thể hỏi: Hoàn thiện và thực nghiệm

## Câu 1: Sản phẩm đã có bao nhiêu bài, phủ những phần nào của chương trình?

Có 23 bài mẫu: lớp 6 có 3 bài, lớp 7 có 5 bài, lớp 8 có 8 bài, lớp 9 có 7 bài. Các bài dùng đủ 6 loại mô phỏng: đồ thị, hình phẳng, hình không gian, thống kê, xác suất và đại số. Mỗi bài nhắm vào một hiểu lầm hay gặp, ví dụ "(a + b)² = a² + b²" hay "tam giác to hơn thì tổng ba góc lớn hơn".

Tất cả bài do nhóm tự soạn, không dịch từ nguồn nào. Một bài kiểm tra tự động bảo đảm khối lớp nào cũng có ít nhất hai bài.

## Câu 2: sin của một góc là gì, và phần mềm giúp học sinh hiểu ra sao?

Trong bài "sin của một góc có phụ thuộc vào kích thước tam giác không?", học sinh kéo điểm B dọc một tia. Tam giác vuông to lên, hai cạnh BC và AB đều dài ra, nhưng tỉ số BC : AB trên màn hình đứng yên ở 0,6. Chỉ khi đổi góc thì tỉ số mới đổi. Vậy tỉ số này thuộc về **góc**, không thuộc về tam giác, và người ta đặt tên cho nó là sin.

## Câu 3: Nút "Xem lại cách dựng" để làm gì?

Hình trên màn hình trông như có sẵn. Nút này dựng lại hình từng bước kèm lời kể, ví dụ "Lấy M là trung điểm của AB". Học sinh thấy điểm nào được chọn tự do và điểm nào sinh ra từ điểm khác, đúng như khi dựng hình bằng thước và compa.

Máy kể được như vậy vì mỗi bài hình học vốn được lưu thành một danh sách các bước dựng theo thứ tự.

*Minh chứng:* [`playback.ts`](../../frontend/src/core/geometry/playback.ts).

## Câu 4: Học sinh dùng điện thoại có làm được không?

Được. Chúng em mở cả 23 bài ở khổ màn hình 360 px bằng một kịch bản tự động và kiểm tra ba điều: trang không tràn ngang, không có lỗi, và mọi nút cao ít nhất 44 px để ngón tay bấm trúng. Lần đo đầu, các nút chỉ cao 38 px và thanh trượt 16 px; chúng em đã sửa.

Phần chưa làm: thử trên điện thoại thật của nhiều hãng. Kịch bản tự động chỉ giả lập kích thước màn hình.

## Câu 5: Làm sao biết sản phẩm thật sự giúp học sinh học tốt hơn?

Phải đo trên lớp học thật, và chúng em đã chuẩn bị cách đo trong [kế hoạch thực nghiệm](ho-so/thuc-nghiem-su-pham.md): hai lớp cùng trình độ, một lớp học bằng MathLab VN, một lớp học cách thông thường, cùng làm một bài kiểm tra trước và sau.

Chúng em chỉ được nói "có hiệu quả" khi đã có số liệu. Phần mềm chạy tốt chưa chứng minh được học sinh hiểu bài hơn.
