# Tổng hợp Nghiên cứu Công nghệ & Khoảng trống của MathLab VN

## 1. Bảng so sánh toàn diện các nền tảng hiện có và MathLab VN

Bảng dưới đây đối chiếu 5 nền tảng/thư viện đã khảo sát mã nguồn thực tế trong `_refs/` với mục tiêu thiết kế của **MathLab VN** trên 12 tiêu chí kỹ thuật, sư phạm và pháp lý:

| Tiêu chí | JSXGraph | Mafs | PhET Sims | Mathigon | GeoGebra | **MathLab VN (Đề xuất)** |
|---|---|---|---|---|---|---|
| **1. Đồ thị & Hình học 2D** | Rất mạnh (hình động, vẽ đồ thị thích ứng) | Tốt cho đồ thị & minh họa cơ bản; thiếu dựng hình Euclid | Chỉ có trong vài mô phỏng lẻ (đồ thị bậc 1, bậc 2) | Có `euclid.js` / Geopad mức vừa phải | Toàn diện nhất thế giới | **Mạnh, tập trung đúng chuẩn THCS** (`Graph2D` + `Geometry2D` có DAG tự viết + JSXGraph vẽ) |
| **2. Hình học không gian 3D** | Yếu (chiếu 2D giả lập, không có trải hình vật lý) | Không có | Hầu như không có cho hình không gian THCS | Có mô hình trải khối đa diện tĩnh/cơ bản | Mạnh nhưng nặng và khó điều khiển trên điện thoại | **Chuyên biệt cho Toán 6–9** (Three.js/R3F: hộp, lăng trụ, chóp đều, trụ, nón, cầu + **hoạt ảnh trải hình net**) |
| **3. Xác suất & Thống kê** | Có hàm vẽ biểu đồ cơ bản | Không có | Có vài sim lẻ (Plinko), có `Random` gắn seed | Có `fermat.js` & mô phỏng xu/xúc xắc (nhưng thiếu seed) | Có bảng tính & công cụ xác suất phức tạp | **Tích hợp sẵn** (Tung xu/xúc xắc 1–10.000 lần với **PRNG có seed**, biểu đồ & số đặc trưng chuẩn SGK VN) |
| **4. Tự tạo bài (No-code Builder)** | Không (phải viết code JS) | Không (phải viết code React/TS) | Không (đóng cứng từng mô phỏng) | Không cho GV phổ thông (phải viết Markdown/TS) | Có (nhưng giao diện phức tạp, thiếu khung 4 bước) | **Có (`ExperimentBuilder`)**: GV/HS kéo thả, khóa đối tượng, soạn câu hỏi 4 bước không cần code |
| **5. Chia sẻ, Phiên bản & Fork** | Không (chỉ là thư viện) | Không (chỉ là thư viện) | Chỉ chia sẻ link sim gốc cố định | Không hỗ trợ GV fork sửa bài | Có chia sẻ bài, nhưng không có lịch sử phiên bản kiểu Git | **Đầy đủ**: Link chia sẻ (`ShareLink`), lịch sử phiên bản (`ExperimentVersion`), khôi phục & `Fork` bài mẫu |
| **6. Quản lý lớp học, Giao bài & Chấm điểm** | Không | Không | PhET-iO trả phí bản quyền cao | Có lớp học cơ bản | Có GeoGebra Classroom (chưa sâu về phân tích dự đoán) | **Tích hợp miễn phí**: Mã lớp (`joinCode`), giao bài có hạn nộp, chấm tự động, thống kê tỉ lệ dự đoán đúng & phân bố đáp án sai |
| **7. Chế độ trình chiếu đồng bộ Realtime** | Không | Không | Không | Không | Không đồng bộ trực tiếp thanh trượt GV → màn hình HS | **Có (WebSocket STOMP)**: GV kéo tham số trên bục giảng, màn hình điện thoại/máy tính HS cập nhật tức thì |
| **8. Giao diện & Thuật ngữ Tiếng Việt** | Chưa có UI sư phạm | Không | Một số bài được cộng đồng dịch, chưa đồng bộ | Dịch một phần rất nhỏ | Có tiếng Việt nhưng nhiều thuật ngữ dịch máy chưa sát SGK | **100% Tiếng Việt chuẩn mực** (hỗ trợ cả dấu phẩy thập phân `,`, ký hiệu góc/hình chuẩn SGK Việt Nam) |
| **9. Bám sát chương trình GDPT 2018 (Lớp 6–9)** | Không (thư viện tổng quát) | Không | Theo chuẩn NGSS/Common Core Mỹ | Theo chương trình Anh/Mỹ | Tổng quát quốc tế | **Thiết kế riêng cho Toán 6–9 GDPT 2018** (gắn mã `curriculumRef` theo từng chương/yêu cầu cần đạt) |
| **10. Quy trình thí nghiệm 4 bước có "Cổng"** | Không | Không | Không (HS tự bấm tự do, dễ lướt qua) | Có chia bước có cổng (`<x-step>`), nhưng theo kiểu đọc sách | Không ép cổng nhận thức | **Cốt lõi của sản phẩm**: **DỰ ĐOÁN → THỬ NGHIỆM → QUAN SÁT → KẾT LUẬN** có cổng kiểm soát giữa mỗi bước |
| **11. Chạy mượt trên máy yếu & cảm ứng** | Rất nhẹ (~200KB gzip), mượt | Nhẹ với ít phần tử, chậm khi nhiều SVG node | Khá mượt nhưng tải từng file HTML lớn | Nhẹ, tối ưu web tốt | Nặng (bundle GWT lớn, tốn RAM trên máy cũ) | **Tối ưu cao**: Code-splitting theo từng Adapter (bài 2D không phải tải Three.js!), Property cập nhật ngoài vòng render React |
| **12. Giấy phép (License)** | `MIT OR LGPL-3.0` (rất thoáng) | `MIT` | Lõi `MIT`, mô phỏng `GPL-3.0` (monorepo mới đóng) | Thư viện `MIT`, nội dung `All rights reserved` | `EUPL 1.2` / Phi thương mại | **Mã nguồn sạch 100% (`MIT`)**, chỉ cài thư viện giấy phép mở tương thích (`MIT` / `Apache-2.0` / `BSD`) |

---

## 2. Phân tích "Khoảng trống" (The Gap) mà MathLab VN lấp vào

Qua khảo sát mã nguồn thực tế và thực tiễn dạy học môn Toán cấp THCS tại Việt Nam theo **Chương trình Giáo dục Phổ thông 2018** (đặc biệt nhấn mạnh *Hoạt động thực hành và trải nghiệm*, phát triển năng lực mô hình hóa toán học và sử dụng công cụ số), hiện đang tồn tại **5 khoảng trống lớn** chưa có công cụ nào giải quyết trọn vẹn:

```mermaid
flowchart TD
    G1["Khoảng trống 1: Thiếu quy trình nhận thức khoa học<br/>(HS kéo thả tự do như chơi game mà không dự đoán & kết luận)"]
    G2["Khoảng trống 2: Độ lệch chương trình GDPT 2018<br/>(Hình chóp tam giác/tứ giác đều, mốt bội, xác suất thực nghiệm lớp 6-9)"]
    G3["Khoảng trống 3: Ngưỡng rào cản kỹ thuật với Giáo viên<br/>(GeoGebra quá phức tạp; PhET/Mathigon không cho tự tạo bài không code)"]
    G4["Khoảng trống 4: Đứt gãy tương tác trên lớp học Việt Nam<br/>(Thiếu trình chiếu đồng bộ realtime & thống kê sai lầm dự đoán ban đầu)"]
    G5["Khoảng trống 5: Thiết bị cấu hình thấp & di động<br/>(Phòng máy cũ hoặc điện thoại tầm trung cần tải nhẹ, chạm nhạy)"]

    ML["GIẢI PHÁP MATHLAB VN"]
    G1 --> ML
    G2 --> ML
    G3 --> ML
    G4 --> ML
    G5 --> ML
```

### 2.1. Khoảng trống về Phương pháp sư phạm: Từ "Xem mô hình" sang "Làm thí nghiệm có cổng"
- Trên GeoGebra hay PhET, học sinh thường kéo thanh trượt ngay lập tức mà **không dừng lại suy đoán trước**, dẫn đến hiện tượng "nhìn thấy nhưng không khắc sâu" (ảo giác hiểu bài – *illusion of understanding*).
- MathLab VN áp dụng mô hình dạy học khám phá **POE mở rộng 4 bước (Predict – Experiment – Observe – Conclude)** có **cổng khóa trạng thái** (học từ `Step` của Mathigon nhưng thiết kế chuyên biệt cho thí nghiệm toán):
  1. **Dự đoán**: Buộc học sinh bộc lộ quan niệm ban đầu (kể cả quan niệm sai, ví dụ tưởng $(a+b)^2 = a^2 + b^2$ hoặc tưởng đường thẳng $y = -2x + 3$ đi lên).
  2. **Thử nghiệm**: Mở khóa mô hình cho học sinh trực tiếp tác động đủ số lần quy định.
  3. **Quan sát**: Đọc và ghi nhận số liệu/hiện tượng từ mô hình.
  4. **Kết luận**: Đối chiếu với dự đoán ban đầu để tự điều chỉnh nhận thức và chốt kiến thức chuẩn.

### 2.2. Khoảng trống về Nội dung đặc thù Toán THCS Việt Nam (GDPT 2018)
- Chương trình Toán 6–9 mới đưa **Xác suất thực nghiệm & Thống kê** xuống ngay từ lớp 6 và đưa **Hình học trực quan** (hình lăng trụ đứng tam giác/tứ giác lớp 7, hình chóp tam giác đều và hình chóp tứ giác đều lớp 8, hình trụ – nón – cầu lớp 9) kèm yêu cầu học sinh nhận biết được **hình khai triển (trải phẳng)**.
- Đồng thời, các quy ước của SGK Việt Nam (như dấu phẩy thập phân `3,5`, định nghĩa tập hợp nhiều mốt, ký hiệu góc và tên bài học) được MathLab VN chuẩn hóa đồng bộ ngay từ tầng nhân.

### 2.3. Khoảng trống về Công cụ sáng tạo cho Giáo viên & Học sinh (`ExperimentBuilder` + `Fork`)
- Thay vì bắt giáo viên học hàng trăm lệnh như GeoGebra hay viết code như Mafs/Mathigon, MathLab VN cung cấp định dạng JSON chuẩn **`ExperimentSpec`** đơn giản, cho phép giáo viên lấy một bài mẫu chuẩn SGK, bấm **`Fork` (Tạo bản sao cải biên)**, khóa bớt các điểm không muốn học sinh làm xô lệch (`locks[]`), sửa câu hỏi 4 bước trong 2 phút rồi giao ngay cho lớp!

### 2.4. Khoảng trống về Dạy học tương tác tại lớp (Realtime Broadcast + Misconception Analytics)
- Trong giờ dạy 45 phút ở trường THCS Việt Nam (sĩ số 35–45 học sinh/lớp), giáo viên rất cần:
  - **Chế độ trình chiếu đồng bộ (`/ws`)**: Giáo viên đổi hệ số $a$ trên máy mình, biểu đồ trên máy/điện thoại học sinh chuyển động đồng thời và số bài nộp nhảy tức thời.
  - **Thống kê nhận thức sai lầm (`Analytics`)**: Ngay sau bước Dự đoán, giáo viên thấy ngay *"68% cả lớp dự đoán sai ở phương án B"*, từ đó dẫn dắt thí nghiệm tháo gỡ đúng chỗ vướng mắc của lớp.

---

## 3. Tổng hợp ma trận kế thừa kỹ thuật vào MathLab VN

| Thành phần của MathLab VN | Học khái niệm / thuật toán từ | Thư viện gọi trực tiếp (npm / Maven) | Phần tự viết 100% (Clean-room) |
|---|---|---|---|
| **Lõi trạng thái phản ứng (`Property`, `DerivedProperty`)** | `phetsims/axon` | React 18 (`useSyncExternalStore`) | Toàn bộ gói `core/property` + cơ chế `reset()` |
| **Khung thí nghiệm 4 bước có cổng (`ExperimentRunner`)** | `mathigon/studio` (`Step`, `Blank`) | KaTeX, Zod | Máy trạng thái 4 bước POE, bộ chấm dung sai & dấu phẩy VN |
| **Đồ thị hàm số (`Graph2DAdapter`)** | `jsxgraph` (`plot.js`), `mafs` (`PlotUtils.tsx`) | `jsxgraph` (MIT), `mathjs` | Bộ biên dịch biểu thức an toàn, tìm giao điểm số học, chế độ vết (`trace`) |
| **Hình học phẳng động (`Geometry2DAdapter`)** | `jsxgraph` (`element.js`), `geogebra` (`AlgoElement`, `AlgorithmSet`), `mafs` (`useMovablePoint`) | `jsxgraph` (chỉ làm lớp vẽ SVG) | Đồ thị phụ thuộc có hướng (`DependencyGraph`), sắp xếp tô-pô, hàm chiếu ràng buộc, phát lại từng bước dựng hình |
| **Hình học không gian (`Solid3DAdapter`)** | `mathigon` (trải đa diện) | `three`, `@react-three/fiber`, `@react-three/drei` | Cây khớp bản lề (`HingeTree`) cho hoạt ảnh trải hình 3D → 2D của 7 khối chuẩn THCS |
| **Xác suất & Thống kê (`ProbabilityAdapter`, `StatisticsAdapter`)** | `phetsims/dot` (`Random`), `phetsims/area-model-common`, `mathigon/fermat.js` | `recharts` (hoặc `chart.js`) | Bộ sinh giả ngẫu nhiên có seed (`Mulberry32`), chạy lô 10.000 phép thử không đơ UI, thống kê chuẩn SGK VN, cân phương trình & diện tích đại số |
| **Hợp đồng dữ liệu & Backend (`ExperimentSpec`, API)** | `geogebra` (`Construction` serialization) | Spring Boot 3, PostgreSQL, Redis, `zod`, `networknt/json-schema-validator`, MapStruct | Toàn bộ schema `ExperimentSpec`, Modular Monolith Java 21, phiên bản/fork, chấm điểm tự động, Analytics & WebSocket STOMP |
