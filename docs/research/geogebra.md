# Nghiên cứu GeoGebra (`github.com/geogebra/geogebra`)

## 1. Tổng quan

| Thuộc tính | Chi tiết |
|---|---|
| **Mục đích** | Hệ thống phần mềm Toán học động toàn diện nhất thế giới (Hình học 2D/3D, Đại số, Bảng tính, CAS, Xác suất), kết nối hai chiều giữa biểu diễn Hình học và biểu diễn Đại số. |
| **Đơn vị phát triển** | GeoGebra GmbH (Áo) – khởi xướng bởi Markus Hohenwarter. |
| **Ngôn ngữ** | Nhân toán học viết bằng **Java** (`source/shared/common/src/main/java/org/geogebra/common/`), biên dịch sang JavaScript chạy trình duyệt qua GWT / TeaVM. |
| **Giấy phép** | Mã nguồn dưới **EUPL 1.2 / GPLv3**, gói phần mềm tổng thể **chỉ miễn phí cho mục đích phi thương mại** (`Construction.java#L6-L15`, `geogebra.org/license`). |
| **Hình thức sử dụng** | **CHỈ THAM KHẢO KHÁI NIỆM KIẾN TRÚC** (tuyệt đối **không dùng lại bất kỳ dòng code hay thư viện nào** của GeoGebra để giữ dự án MathLab VN hoàn toàn sạch bản quyền MIT/Apache-2.0). |

---

## 2. Kiến trúc và các file/lớp quan trọng

### 2.1. Sơ đồ kiến trúc Kernel – Construction – Multi-View của GeoGebra

```mermaid
flowchart LR
    subgraph Kernel["Nhân Toán học (org.geogebra.common.kernel)"]
        Cons["Construction: ceList, step, geoTable (Construction.java)"]
        Geo["GeoElement: Điểm, Đường, Số, Hàm (geos/GeoElement.java)"]
        Algo["AlgoElement: input[] -> compute() -> output[] (algos/AlgoElement.java)"]
        AlgoSet["AlgorithmSet: Danh sách cập nhật thứ tự tô-pô (algos/AlgorithmSet.java)"]
    end

    subgraph Views["Các Khung nhìn đồng bộ (Observer Pattern qua View interface)"]
        EV["EuclidianView (Khung Hình học 2D/3D)"]
        AV["AlgebraView (Khung Đại số: giá trị / định nghĩa)"]
        CP["ConstructionProtocol (Lịch sử từng bước dựng hình)"]
    end

    subgraph IO["Lưu trữ"]
        XML["MyXMLio -> geogebra.xml nén ZIP .ggb (io/MyXMLio.java)"]
    end

    Cons -->|"lưu tuần tự"| Geo
    Cons -->|"lưu tuần tự"| Algo
    Geo -->|"algoUpdateSet"| AlgoSet
    Algo -->|"parentAlgo của"| Geo
    Geo -->|"updateCascade() -> kernel.notifyUpdate()"| EV
    Geo -->|"kernel.notifyUpdate()"| AV
    Cons -->|"step pointer (-1..N-1)"| CP
    Cons <-->|"tuần tự hóa / đọc lại"| XML
```

### 2.2. Các file và lớp cốt lõi trong `_refs/geogebra`

- **`_refs/geogebra/source/shared/common/src/main/java/org/geogebra/common/kernel/Construction.java`**: Trái tim quản lý toàn bộ bản dựng hình:
  - `ceList: ArrayList<ConstructionElement>` (dòng `152`): Lưu lịch sử dựng hình tuyến tính.
  - `step: int` (dòng `139`): Con trỏ bước hiện tại (`-1 ... ceList.size() - 1`), cho phép tua đi/tua lại từng bước dựng hình như xem băng video!
  - `geoTable: HashMap<String, GeoElement>` (dòng `158`): Bảng ký hiệu ánh xạ tên biến (`"A"`, `"d"`, `"f"`) sang đối tượng toán học.
  - `getConstructionXML` & `getConstructionElementsXML` (dòng `1273-1321`): Xuất toàn bộ lịch sử dựng hình ra định dạng khai báo để lưu trữ.
- **`.../common/kernel/algos/AlgoElement.java`**: Lớp trừu tượng biểu diễn một **phép dựng hình** (ví dụ: `AlgoMidpoint`, `AlgoAngularBisectorPoints`, `AlgoIntersectLines`). Tách rõ mảng đầu vào `input: GeoElement[]` (dòng `63`), hàm tính toán `compute()`, và mảng đầu ra `output: GeoElement[]` (dòng `75`).
- **`.../common/kernel/geos/GeoElement.java`**: Lớp gốc của mọi đối tượng toán học. Giữ tham chiếu `parentAlgo` (dòng `1858` – đối tượng này sinh ra từ phép dựng nào; nếu `null` thì là đối tượng tự do kéo được!) và `algoUpdateSet: AlgorithmSet` (dòng `305`), thực thi lan truyền cập nhật `updateCascade` (dòng `3170-3275`) trong khối gom lô `kernel.notifyBatchUpdate()` / `notifyEndBatchUpdate()`.
- **`.../common/kernel/algos/AlgorithmSet.java`**: Cấu trúc dữ liệu lai giữa `HashSet<AlgoElement>` (tra cứu trùng lặp $O(1)$) và danh sách liên kết đơn sắp thứ tự theo chỉ số dựng hình `constructionIndex` (dòng `28-147`), đảm bảo thứ tự tô-pô khi cập nhật dây chuyền.
- **`.../common/gui/view/algebra/AlgebraView.java`**: Khung Đại số cài đặt interface `View`, phân loại đối tượng theo `SortMode` (`DEPENDENCY`: Tự do / Phụ thuộc / Phụ trợ; `TYPE`; `ORDER`: Thứ tự dựng hình, dòng `70-94`).
- **`.../common/io/MyXMLio.java`**: Cơ chế đóng gói file `.ggb` (thực chất là file nén ZIP chứa `geogebra.xml`, `geogebra_thumbnail.png`, dòng `51-76`).

---

## 3. Các kỹ thuật đáng học

### Kỹ thuật 1: Tách "Đối tượng hình học (`Geo`)" và "Phép dựng hình (`Algo`)" + Construction Protocol

- **Vấn đề**: Nếu chỉ lưu tọa độ tức thời của các điểm $\{ A(0,0), B(4,0), M(2,0) \}$ vào cơ sở dữ liệu, khi mở lại bài thí nghiệm, phần mềm sẽ không biết $M$ là điểm tự do tình cờ nằm ở $(2,0)$ hay $M$ là **trung điểm bắt buộc** của đoạn $AB$! Đồng thời, học sinh yếu hình rất cần nút **"Xem từng bước dựng hình"** (bước 1 vẽ $\triangle ABC$, bước 2 dựng phân giác $AD$, bước 3 đo tỉ số $\frac{DB}{DC}$) để hiểu cách vẽ hình trên giấy vở.
- **Cách GeoGebra giải quyết** (`Construction.java#L137-L156`, `AlgoElement.java#L61-L177`):
  - Lưu **công thức sinh ra đối tượng** (Construction Step / Command) thay vì chỉ lưu tọa độ kết quả: đối tượng tự do không có `parentAlgo`; đối tượng phụ thuộc lưu rõ `algoType` (ví dụ `MIDPOINT`, `PERPENDICULAR_LINE`, `ANGLE_BISECTOR`) và danh sách `inputIds`.
  - Biến con trỏ `step` cho biết các phần tử có chỉ số `index <= step` được hiển thị, còn `index > step` tạm ẩn đi – tạo thành tính năng tua từng bước dựng hình cực kỳ trực quan mà không tốn thêm bộ nhớ.
- **Pseudo-code TỰ VIẾT**:
  ```text
  KIỂU ConstructionStepSpec =
    | { id, kind: "FREE_POINT", x, y, label }
    | { id, kind: "SEGMENT", p1Id, p2Id, label }
    | { id, kind: "MIDPOINT", p1Id, p2Id, label }
    | { id, kind: "PERPENDICULAR", pointId, lineId, label }
    | { id, kind: "PARALLEL", pointId, lineId, label }
    | { id, kind: "ANGLE_BISECTOR", vertexId, ray1PointId, ray2PointId, label }

  LỚP ConstructionPlayer:
    steps: List<ConstructionStepSpec>
    buocHienTai: int // từ 0 đến steps.length

    HÀM tuaDenBuoc(k):
      buocHienTai = gioiHanTrongDoan(k, 0, steps.length)
      VỚI i TỪ 0 ĐẾN steps.length - 1:
        idDoiTuong = steps[i].id
        datHienThi(idDoiTuong, i < buocHienTai)
  ```
- **Cách áp dụng vào MathLab VN**:
  Đưa trực tiếp mảng `constructionSteps[]` vào `ExperimentSpec` (JSONB lưu trong PostgreSQL, kiểm tra bằng Zod + JSON Schema dùng chung ở `/contracts`). Nhờ vậy:
  1. Định dạng JSON gọn nhẹ, đọc hiểu được bằng mắt thường (thay vì XML nén ZIP phức tạp như `.ggb`), lưu thẳng vào cột `JSONB` của PostgreSQL 16 để truy vấn và kiểm soát phiên bản (`ExperimentVersion`).
  2. `Geometry2DAdapter` có sẵn thanh điều khiển **"Phát lại cách dựng hình (Bước $k / N$)"** hỗ trợ đắc lực cho học sinh lớp 7–8 tập vẽ hình bằng thước và compa!

---

### Kỹ thuật 2: Liên kết hai chiều Khung Đại số ↔ Khung Hình học (Dual-Representation Sync)

- **Vấn đề**: Học sinh THCS thường tách rời Đại số và Hình học thành hai môn riêng biệt: nhìn phương trình $y = 2x - 1$ không hình dung ra độ dốc đường thẳng, hoặc kéo đỉnh tam giác nhưng không thấy các con số độ dài/góc biến thiên theo quy luật nào.
- **Cách GeoGebra giải quyết** (`GeoElement.java#L3010-L3177`, `AlgebraView.java#L29-L95`):
  Áp dụng mẫu **Observer (`Kernel` → nhiều `View`)** có gom lô (`notifyBatchUpdate` / `notifyEndBatchUpdate`): cả `EuclidianView` (khung vẽ) và `AlgebraView` (bảng công thức/giá trị) cùng quan sát một tập đối tượng gốc. Khi kéo điểm trên khung vẽ, biểu thức ở khung Đại số nhảy số tức thì; ngược lại khi sửa hệ số ở khung Đại số, đường cong trên khung vẽ dịch chuyển ngay lập tức. Ngoài ra, `AlgebraView` tách rõ đối tượng **Tự do** (học sinh sửa/kéo được) và đối tượng **Phụ thuộc** (chỉ đọc kết quả).
- **Pseudo-code TỰ VIẾT**:
  ```text
  // Mọi thay đổi từ Thanh trượt Đại số hay Kéo thả Hình học đều hội tụ về Model:
  HÀM khiSuaThamSoDaiSo(tenThamSo, giaTriMoi):
    model.params.get(tenThamSo).set(giaTriMoi) // Tự động kích hoạt cả AlgebraPanel & CanvasView

  HÀM khiKeoDiemTrenHinh(pointId, toaDoMoi):
    NẾU model.isLocked(pointId): KẾT_THÚC
    model.updateFreePoint(pointId, toaDoMoi)   // Tính lại DAG -> phát thông báo cho bảng số đo
  ```
- **Cách áp dụng vào MathLab VN**:
  Mỗi màn hình thí nghiệm của MathLab VN bố trí bố cục 2 cột (trên máy tính) hoặc ngăn kéo trượt (trên điện thoại): một bên là vùng mô phỏng trực quan, bên kia là bảng tham số + biểu thức KaTeX + bảng số đo thời gian thực, phân màu rõ đối tượng **Tự do (kéo được)** và **Phụ thuộc / Đã khóa (`locks[]`)**.

---

### Kỹ thuật 3: Gom tập cập nhật không trùng lặp bằng Cấu trúc lai (`HashSet` + Danh sách thứ tự dựng hình)

- **Vấn đề**: Giả sử điểm $A$ thay đổi kéo theo $M$ (trung điểm $AB$) và $N$ (trung điểm $AC$), rồi đoạn $MN$ (đường trung bình) phụ thuộc vào cả $M$ và $N$ (đồ thị hình thoi – diamond dependency). Nếu duyệt đệ quy ngây thơ từ $A \to M \to MN$ rồi $A \to N \to MN$, đoạn $MN$ sẽ bị tính lại **2 lần** (và nếu lồng $k$ tầng hình thoi sẽ bùng nổ thành $2^k$ lần tính!).
- **Cách GeoGebra giải quyết** (`AlgorithmSet.java#L28-L147`, `GeoElement.java#L3221-L3229`):
  Gom tất cả các thuật toán bị ảnh hưởng vào một tập hợp không trùng lặp (`HashSet`), đồng thời duyệt thực thi theo đúng thứ tự chỉ số dựng hình tăng dần (`constructionIndex` / `ID`). Vì mọi đối tượng con luôn sinh ra sau cha của nó nên duyệt tăng dần theo thứ tự tô-pô đảm bảo cả $M$ và $N$ đều đã tính xong **trước khi** tính $MN$ đúng **1 lần duy nhất**!
- **Pseudo-code TỰ VIẾT**:
  ```text
  // Tránh bùng nổ 2^k trên đồ thị phụ thuộc hình thoi (A -> M, A -> N, M & N -> MN)
  HÀM capNhatKhongTrungLap(nutKhoiPhat, doThi):
    tapAnhHuong = thuThapConChauBFS(nutKhoiPhat, doThi) // Mỗi nút chỉ vào Set tối đa 1 lần!
    danhSachSapXep = sapXepTheoChiSoTopo(tapAnhHuong)   // cha luôn đứng trước mọi con
    VỚI MỖI nut TRONG danhSachSapXep:
      nut.tinhToanLai() // Đảm bảo MN chỉ tính đúng 1 lần sau cả M và N
  ```
- **Cách áp dụng vào MathLab VN**:
  Cài đặt bài kiểm thử đơn vị (unit test Vitest) cho trường hợp **đồ thị phụ thuộc hình thoi (diamond DAG)** trong `DependencyGraph` ở GĐ3 để chứng minh mỗi đối tượng phụ thuộc chỉ gọi hàm `recompute()` đúng 1 lần trong một chu kỳ kéo thả.

---

## 4. Hạn chế đối với học sinh THCS Việt Nam

1. **Giao diện "ngợp" tính năng (Feature Overload)**: GeoGebra Classic/Suite có hàng trăm công cụ và lệnh CAS đại học, khiến học sinh lớp 6–7 lần đầu mở lên rất bối rối không biết bấm vào đâu, dễ thao tác nhầm làm hỏng hình của giáo viên dựng sẵn.
2. **Nặng tài nguyên trên máy yếu**: Bản biên dịch Java sang JS (GWT) của GeoGebra có dung lượng tải ban đầu lớn (nhiều MB), khởi tạo chậm trên máy tính phòng máy cũ hoặc mạng 3G/4G yếu ở vùng nông thôn.
3. **Thiếu quy trình thí nghiệm khoa học có "cổng" kiểm soát**: GeoGebra Classroom cho phép giáo viên xem màn hình học sinh nhưng bản thân bài tập GeoGebra mặc định không ép buộc chu trình nhận thức 4 bước có cổng khóa **Dự đoán → Thử nghiệm → Quan sát → Kết luận** và thống kê tỉ lệ dự đoán sai theo lớp như MathLab VN.
4. **Rào cản bản quyền**: Giấy phép phi thương mại và copyleft EUPL/GPL khiến các nhóm phát triển nền tảng giáo dục mở tại Việt Nam không thể tích hợp trực tiếp mã nguồn nhân GeoGebra vào sản phẩm giấy phép thoáng (MIT).

---

## 5. Kỹ thuật đã áp dụng
- **GĐ3 – Lưu các bước dựng thay vì tọa độ:** [`contracts/construction.ts`](../../frontend/src/contracts/construction.ts) và [`core/geometry/construction.ts`](../../frontend/src/core/geometry/construction.ts). Đồ thị hình thoi được tính đúng một lần, có test.
- **GĐ7 – Phát lại từng bước dựng:** [`playback.ts`](../../frontend/src/core/geometry/playback.ts) và `showSteps()` trong [`Geometry2DAdapter.ts`](../../frontend/src/features/geometry2d/Geometry2DAdapter.ts). Ý tưởng lấy từ `Construction.setStep()` (`_refs/geogebra/source/shared/common/src/main/java/org/geogebra/common/kernel/Construction.java#L1885`): các đối tượng tới bước hiện tại thì hiện, phần sau thì ẩn. Khác GeoGebra ở hai chỗ: mỗi bước có lời kể tiếng Việt gọi tên đường theo các điểm dựng ra nó, và số đo đang bị giấu ở bước Dự đoán thì phát lại cũng không làm lộ.
