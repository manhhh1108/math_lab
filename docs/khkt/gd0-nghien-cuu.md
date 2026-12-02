# GĐ0 – Bộ Câu Hỏi Phản Biện Ban Giám Khảo KHKT & Gợi Ý Trả Lời

> **Giai đoạn 0**: Nghiên cứu tổng quan công nghệ, xác định khoảng trống khoa học – sư phạm và thiết kế kiến trúc tổng thể **MathLab VN**.

---

## Câu hỏi 1: "Hiện nay đã có GeoGebra và PhET hoàn toàn miễn phí và rất nổi tiếng. Vậy đề tài MathLab VN của các em có điểm mới gì, hay chỉ là làm lại cái người ta đã làm?"

### Gợi ý trả lời dễ hiểu, thuyết phục
Thưa thầy/cô trong Ban Giám khảo, chúng em đã trực tiếp khảo sát mã nguồn và thực tế sử dụng của cả GeoGebra, PhET và Mathigon (bảng đối chiếu trong `docs/research/00-tong-hop.md`), và phát hiện **3 khoảng trống thực tế tại trường THCS Việt Nam** mà các công cụ trên chưa giải quyết được:
1. **Về phương pháp nhận thức**: Khi mở GeoGebra hay PhET, học sinh thường kéo thanh trượt ngẫu nhiên như xem hoạt hình vài giây rồi dừng lại, không suy đoán trước nên rất nhanh quên. MathLab VN thiết kế **quy trình thí nghiệm 4 bước có "cổng" khóa** (*Dự đoán → Thử nghiệm → Quan sát → Kết luận*): học sinh bắt buộc phải đưa ra dự đoán ban đầu và thực hiện đủ thao tác thí nghiệm thì cổng tiếp theo mới mở.
2. **Về sự khớp nối với Chương trình GDPT 2018 Việt Nam**: MathLab VN hỗ trợ chuẩn ký hiệu Việt Nam (dấu phẩy thập phân `3,5`, bài toán nhiều mốt trong thống kê lớp 7–9, hoạt ảnh trải phẳng hình lăng trụ đứng và hình chóp đều lớp 7–8, xác suất thực nghiệm có hạt giống tái lập).
3. **Về phía giáo viên trên lớp 45 phút**: Giáo viên thấy ngay thống kê *"bao nhiêu phần trăm học sinh trong lớp vừa dự đoán sai ở phương án nào"* để giảng đúng chỗ hổng kiến thức, đồng thời có chế độ **trình chiếu đồng bộ thời gian thực** lên điện thoại/máy tính của cả lớp và công cụ `Fork` sửa bài trong 2 phút không cần viết code.

---

## Câu hỏi 2: "Tại sao các em lại thiết kế quy trình đúng 4 bước Dự đoán → Thử nghiệm → Quan sát → Kết luận và đặt 'cổng' chặn giữa các bước? Nhỡ học sinh dự đoán sai ở bước 1 thì có bị chặn không cho làm tiếp không?"

### Gợi ý trả lời dễ hiểu, thuyết phục
Thưa thầy/cô, quy trình này dựa trên mô hình dạy học khám phá **POE (Predict – Observe – Explain)** mở rộng trong khoa học giáo dục:
- **Điểm tinh tế nhất ở Bước 1 (Dự đoán)** là: cổng chỉ kiểm tra học sinh **đã suy nghĩ và chọn/nhập một dự đoán**, chứ **KHÔNG chặn nếu dự đoán sai và cũng chưa báo đúng/sai ngay**!
- Lý do là nếu báo sai ngay ở bước 1, học sinh sẽ bấm mò đáp án khác cho qua cổng mà mất đi động lực tự kiểm chứng. Ngược lại, khi giữ nguyên dự đoán ban đầu (ví dụ học sinh đoán $(a+b)^2 = a^2 + b^2$) rồi sang **Bước 2 (Thử nghiệm)** tự tay kéo hình thấy xuất hiện thêm hai hình chữ nhật $ab$, sự "xung đột nhận thức" đó giúp các em nhớ kiến thức sâu gấp nhiều lần.
- Sang cổng **Bước 2 → Bước 3**, hệ thống kiểm tra trên trạng thái mô hình xem học sinh đã thực sự kéo thử nhiều trường hợp (ví dụ cả $a > 0$ và $a < 0$) chưa, tránh tình trạng học sinh chưa làm thí nghiệm đã nhảy tới chép kết luận.

---

## Câu hỏi 3: "Các em có tham khảo các phần mềm mã nguồn mở nước ngoài. Làm sao Ban Giám khảo biết đâu là thư viện có sẵn, đâu là thuật toán do chính các em tự nghiên cứu và lập trình?"

### Gợi ý trả lời dễ hiểu, thuyết phục
Thưa thầy/cô, ngay từ Giai đoạn 0 chúng em đặt nguyên tắc **liêm chính học thuật** lên hàng đầu và công bố minh bạch trong file `THIRD_PARTY.md`:
1. **Nhóm Thư viện nền (giống như dùng gạch, xi măng chuẩn)**: Chúng em dùng `JSXGraph` (nhánh giấy phép MIT) để vẽ nét SVG trên màn hình 2D, `Three.js` để vẽ lưới tam giác WebGL 3D, và `math.js` để đọc công thức không dùng hàm `eval` nguy hiểm.
2. **Nhóm Tự nghiên cứu và Tự viết mới 100% (phần trí tuệ cốt lõi của đề tài)**:
   - Tự cài đặt **Đồ thị phụ thuộc có hướng (DAG) và thuật toán sắp xếp tô-pô Kahn** để khi kéo một điểm tự do, các trung điểm, đường phân giác, giao điểm phụ thuộc tự tính lại đúng thứ tự và không tính lặp trên đồ thị hình thoi.
   - Tự cài đặt lõi trạng thái phản ứng `Property`, bộ sinh số giả ngẫu nhiên có hạt giống `Mulberry32`, cây khớp bản lề `HingeTree` để trải phẳng khối 3D thành hình 2D, khung máy trạng thái 4 bước và toàn bộ hệ thống máy chủ quản lý lớp học, chấm bài tự động.
3. Đối với các phần mềm có giấy phép hạn chế như GeoGebra (phi thương mại/EUPL) hay nội dung của Mathigon, chúng em **tuyệt đối không sao chép bất kỳ dòng lệnh hay bài học nào**, chỉ đọc tài liệu kiến trúc để hiểu bài toán rồi tự thiết kế cấu trúc JSON `ExperimentSpec` riêng.

---

## Câu hỏi 4: "Ở nhiều trường THCS hiện nay, máy tính phòng tin học cấu hình khá cũ hoặc học sinh dùng điện thoại giá rẻ. Phần mềm có cả đồ họa 2D lẫn 3D thế này liệu chạy có bị giật, đơ máy không?"

### Gợi ý trả lời dễ hiểu, thuyết phục
Thưa thầy/cô, chúng em giải quyết bài toán máy yếu ngay từ thiết kế kiến trúc bằng **3 giải pháp kỹ thuật cụ thể** (ghi tại `ADR-0002`):
1. **Tải phân mảnh theo nhu cầu (Code-Splitting)**: Khi học sinh mở bài Đồ thị hay Hình phẳng 2D, trình duyệt **không hề tải thư viện 3D Three.js** về máy, giúp trang mở nhanh ngay cả trên mạng 4G yếu.
2. **Cập nhật ngoài vòng vẽ lại giao diện (Reactive Property)**: Khi học sinh kéo thanh trượt 60 lần/giây, chỉ riêng đường cong trên bảng vẽ cập nhật trực tiếp qua đối tượng `Property`, toàn bộ khung câu hỏi và chữ xung quanh đứng yên không phải tính toán lại.
3. **Tính toán toàn bộ phía trình duyệt (Client-side Simulation)**: Khi kéo hình hay tung xúc xắc 10.000 lần, phép toán chạy ngay trên máy học sinh trong vài mili-giây mà không phải chờ gửi đi – nhận về từ máy chủ; máy chủ chỉ nhận gói dữ liệu rất nhỏ khi lưu hoặc nộp bài.

---

## Câu hỏi 5: "Nếu một giáo viên giao bài thí nghiệm cho lớp làm về nhà, sau đó giáo viên lại vào sửa câu hỏi của bài đó cho lớp khác, thì kết quả của lớp đang làm dở có bị lộn xộn không?"

### Gợi ý trả lời dễ hiểu, thuyết phục
Thưa thầy/cô, đây chính là vấn đề chúng em đã lường trước trong thiết kế cơ sở dữ liệu (`ADR-0004`):
- Chúng em tách bảng **Bài thí nghiệm (`Experiment`)** và bảng **Phiên bản đề bất biến (`ExperimentVersion`)** – tương tự cách lưu lịch sử phiên bản của Git.
- Mỗi lần giáo viên lưu sửa đổi sẽ sinh ra một phiên bản mới (`v1`, `v2`, `v3`...), còn phiên bản cũ giữ nguyên không bao giờ bị ghi đè.
- Khi giao bài cho lớp 8A (`Assignment`), hệ thống gắn chặt với **mã phiên bản đề lúc giao** (ví dụ `v1`). Vì vậy dù tối hôm đó thầy/cô có sửa bài thành `v2` để dạy lớp 8B, toàn bộ học sinh lớp 8A vẫn làm và được chấm chính xác theo đề `v1`, đảm bảo tính công bằng và chính xác tuyệt đối cho số liệu thống kê sư phạm!
