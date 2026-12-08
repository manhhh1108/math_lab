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

## Câu 6: Học sinh gõ "9 cm" thay vì "9" thì có bị chấm sai không?

Không. Máy chấp nhận đáp án gõ kèm **đúng đơn vị của câu hỏi**, kể cả các cách viết tương đương như "cm2" thay cho "cm²" hay "độ" thay cho "°". Nhưng gõ "9 m" ở câu hỏi đơn vị cm thì máy không đoán hộ, vì đó là sai thật.

Ngay khi gõ, dưới ô trả lời hiện dòng "Máy đọc được: 9 cm". Nếu máy không hiểu, ví dụ "chín", thì máy nhắc cách gõ và chưa cho đi tiếp. Dòng này không nói đúng hay sai, chỉ cho biết máy đã đọc thành số nào.

Bộ đọc số được viết hai lần: một lần trên trình duyệt để nhắc ngay, một lần trên máy chủ để chấm điểm. Cả hai cùng chạy qua một bảng ví dụ chung nên không thể đọc lệch nhau.

*Minh chứng:* [`numeric.ts`](../../frontend/src/core/grading/numeric.ts), [`NumericAnswers.java`](../../backend/src/main/java/vn/mathlab/submission/NumericAnswers.java), [`numeric-answers.json`](../../contracts/examples/numeric-answers.json).

## Câu 7: Học sinh có thể xem kết quả thí nghiệm rồi quay lại sửa dự đoán không?

Ở bài được giao thì không. Dự đoán bị khoá ngay khi rời bước 1. Nút "Đặt lại thí nghiệm" chỉ đưa mô phỏng về ban đầu, còn dự đoán vẫn giữ nguyên. Tải lại trang cũng không mở khoá, vì bài đang làm được tự lưu cả phần dự đoán. Nếu không khoá như vậy, con số "bao nhiêu em dự đoán đúng" sẽ không còn ý nghĩa.

Còn khi luyện tập tự do, học sinh vẫn được làm lại từ đầu bao nhiêu lần tuỳ thích.

Giới hạn cần nói thật: khoá này nằm trên trình duyệt. Một học sinh cố tình xoá dữ liệu trình duyệt vẫn có thể làm lại từ đầu.

## Câu 8: Ở bước Quan sát, vì sao màn hình nhắc lại dự đoán của học sinh?

Phương pháp Dự đoán → Quan sát → Giải thích dựa vào lúc học sinh thấy điều mình nghĩ khác với điều mình vừa quan sát. Nếu đã quên mình đoán gì, em sẽ bỏ lỡ lúc đó. Vì vậy bước Quan sát và Kết luận hiện ô "Lúc đầu em đoán: …" kèm lý do em đã viết.

Ô này cố ý không nói em đoán đúng hay sai: em phải tự so sánh với kết quả thí nghiệm.

## Câu 9: File Excel được tạo ra như thế nào?

File .xlsx thực chất là một file nén zip chứa vài file văn bản XML: một file liệt kê các trang tính, một file chứa các ô, một file kiểu chữ. Chúng em tự viết đoạn mã tạo các file XML đó và đóng gói zip ngay trên trình duyệt, không cần thư viện ngoài và không gửi dữ liệu đi đâu. Mỗi tệp trong zip có mã kiểm tra CRC-32 để phần mềm mở file biết tệp có bị hỏng hay không.

Chúng em chọn .xlsx thay vì CSV vì Excel trên máy cài tiếng Việt hiểu dấu phẩy là dấu thập phân: mở file CSV thì các cột bị dồn vào một, còn điểm "6.67" biến thành chữ. Trong file .xlsx, điểm luôn là số nên tính trung bình được ngay.

*Minh chứng:* [`xlsx.ts`](../../frontend/src/core/export/xlsx.ts).

## Câu 10: Học sinh lớp 6 chưa có email thì đăng nhập thế nào?

Giáo viên dán danh sách họ tên của lớp vào trang lớp học. Máy tạo cho mỗi em một tên đăng nhập và một mật khẩu, rồi in thành phiếu cắt rời để phát.
- Tên đăng nhập lấy theo tên gọi không dấu cộng mã lớp, ví dụ "khoi.k7mp2q", để em dễ nhớ và không trùng với lớp khác.
- Mật khẩu là 8 ký tự ngẫu nhiên, bỏ các ký tự dễ nhầm như số 0 với chữ o.

Em nào quên mật khẩu thì giáo viên bấm "Cấp lại mật khẩu". Mật khẩu cũ hết tác dụng, và em bị đăng xuất khỏi mọi máy đang dùng.

Máy chủ chỉ lưu mật khẩu dưới dạng đã băm nên không xem lại được mật khẩu cũ, vì vậy phiếu chỉ in được một lần. Giáo viên cũng chỉ cấp lại được cho tài khoản do mình tạo, để không ai chiếm được tài khoản em tự đăng ký bằng email.

## Câu 11: Đoán sai có bị trừ điểm không? Học sinh biết điều đó bằng cách nào?

Không. Điểm chỉ tính ở bước Quan sát và Kết luận. Màn kết quả ghi rõ "Dự đoán ban đầu (không tính điểm)" và viết bằng giọng trung tính, ví dụ "Khác với kết quả thí nghiệm: Một hình chữ nhật", không gạch đỏ như câu làm sai. Nếu đoán sai mà bị gạch đỏ, lần sau học sinh sẽ ngại nói thật suy nghĩ của mình, và giáo viên mất đúng thông tin cần nhất.

Câu nào làm sai ở bước Quan sát hay Kết luận thì màn kết quả hiện luôn đáp án đúng, để em biết mình sai ở đâu ngay lúc còn nhớ bài.
