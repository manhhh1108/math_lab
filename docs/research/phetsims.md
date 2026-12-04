# Nghiên cứu PhET Interactive Simulations (`github.com/phetsims`)

## 1. Tổng quan

| Thuộc tính | Chi tiết |
|---|---|
| **Mục đích** | Hệ sinh thái mô phỏng tương tác Toán & Khoa học hàng đầu thế giới dành cho học sinh phổ thông, nổi tiếng với triết lý "khám phá trực quan tối giản, phản hồi tức thì". |
| **Đơn vị phát triển** | Đại học Colorado Boulder (Mỹ). |
| **Các repo đã khảo sát** | `axon` (reactive state), `dot` (toán & PRNG có seed), `scenery` (scene graph, cảm ứng & tiếp cận), `example-sim` (cấu trúc chuẩn một mô phỏng, commit `dfbfb42`), `area-model-algebra` (`8d5250d`) & `area-model-common` (mô hình diện tích cho đại số). *(Lưu ý thực tế: PhET vừa đóng gói dần các mô phỏng lẻ vào monorepo nội bộ ở commit cuối trên `main`, nên mã nguồn mô phỏng nằm nguyên vẹn tại `HEAD~1` / nhánh phát hành `area-model-algebra-1.3`).* |
| **Ngôn ngữ** | TypeScript & JavaScript (ES6). |
| **Giấy phép** | Thư viện lõi (`axon`, `dot`, `scenery`): **`MIT`**. Các mô phỏng (`example-sim`, `area-model-algebra`): **`GPL-3.0`**. |
| **Hình thức sử dụng** | **THAM KHẢO** (học mẫu thiết kế `Property` quan sát được, tách `Model–View`, PRNG có seed và mô hình diện tích đại số; **tự viết lại hoàn toàn bằng TypeScript sạch**, tuyệt đối không sao chép mã GPL-3.0 và không phụ thuộc toolchain `chipper` nội bộ của PhET). |

---

## 2. Kiến trúc và các file/lớp quan trọng

### 2.1. Sơ đồ kiến trúc chuẩn một mô phỏng PhET

```mermaid
flowchart LR
    subgraph Model["Tầng Model (Thuần toán học, không biết DOM/Pixel)"]
        Prop["Property<T> / NumberProperty (axon/js/Property.ts)"]
        Derived["DerivedProperty (axon/js/DerivedProperty.ts)"]
        Emitter["TinyEmitter / Emitter (axon/js/TinyEmitter.ts)"]
        RNG["Random có seed (dot/js/Random.ts)"]
        SimModel["ScreenModel: reset(), step(dt)"]
    end

    subgraph Bridge["Cầu nối Tọa độ"]
        MVT["ModelViewTransform2 (Toán ↔ Màn hình)"]
    end

    subgraph View["Tầng View (Chỉ đọc Model & gửi thao tác người dùng)"]
        ScreenView["ScreenView (example-sim/.../MagnetsScreenView.ts)"]
        Drag["DragListener: allowTouchSnag (scenery/js/listeners/)"]
        PDOM["ParallelDOM: Bàn phím & Trình đọc màn hình"]
        ResetBtn["ResetAllButton -> model.reset()"]
    end

    Prop -->|"lazyLink / tính tự động"| Derived
    Prop -->|"link(listener) thông báo 1 chiều"| ScreenView
    Drag -->|"cập nhật qua MVT ngược"| Prop
    ResetBtn -->|"khôi phục _initialValue"| SimModel
    SimModel --> Prop
    SimModel --> RNG
    MVT --- ScreenView
    ScreenView --> PDOM
```

### 2.2. Các file và lớp cốt lõi trong `_refs/phetsims`

- **`_refs/phetsims/axon/js/ReadOnlyProperty.ts` & `Property.ts`**: Lõi trạng thái phản ứng (Observable Property). Lưu giá trị hiện tại cùng `_initialValue` (`Property.ts#L15-L60`), hỗ trợ `link(listener)` (gọi ngay lập tức với giá trị hiện tại rồi lắng nghe thay đổi), `lazyLink(listener)` (chỉ gọi khi thay đổi), chống đệ quy vô hạn (`reentrant`, `ReadOnlyProperty.ts#L147`) và `reset()`.
- **`_refs/phetsims/axon/js/DerivedProperty.ts` & `Multilink.ts`**: Thuộc tính dẫn xuất chỉ-đọc (dòng `56-145`), tự động tính lại từ danh sách `dependencies` và cấm gọi `set()` trực tiếp để bảo toàn tính đúng đắn dữ liệu.
- **`_refs/phetsims/dot/js/Random.ts`**: Bộ sinh số giả ngẫu nhiên hướng đối tượng có `seed` (dòng `29-180`), đếm `numberOfCalls` và tách biệt hoàn toàn với `Math.random()` toàn cục để tái lập thí nghiệm xác suất.
- **`_refs/phetsims/example-sim/js/magnets/model/MagnetsModel.ts` & `view/MagnetsScreenView.ts` & `view/BarMagnetNode.ts`**: Mẫu chuẩn mực tách Model–View: `MagnetsModel` hoàn toàn không import bất kỳ lớp giao diện nào; `BarMagnetNode` (`BarMagnetNode.ts#L46-L62`) chỉ đăng ký `barMagnet.positionProperty.link(...)` để dịch chuyển hình vẽ và gắn `DragListener({ allowTouchSnag: true })`.
- **`_refs/phetsims/area-model-common/js/common/model/Area.js` & `PartitionedArea.js` & `Polynomial.js`**: Mô hình hóa hình chữ nhật chia vách ngang/dọc (`OrientationPair<Partition[]>`) biểu diễn tích đa thức $(x + a)(x + b)$ bằng tổng diện tích các ô con (`totalAreaProperty` là `DerivedProperty` nhân tổng ngang với tổng dọc, `Area.js#L66-L70`).
- **`_refs/phetsims/scenery/js/accessibility/pdom/ParallelDOM.ts`**: Duy trì một cây HTML ẩn song song với Canvas/SVG để học sinh có thể điều khiển đối tượng toán học bằng bàn phím (`Tab`, phím mũi tên) và trình đọc màn hình.

---

## 3. Các kỹ thuật đáng học

### Kỹ thuật 1: `Property<T>` và `DerivedProperty<T>` có khả năng `reset()` tức thì

- **Vấn đề**: Trong React thông thường, nếu lưu tham số mô phỏng ($a, b, c$ của hàm số hoặc tốc độ tung xúc xắc) trực tiếp bằng `useState`, mỗi khi học sinh kéo thanh trượt liên tục 60 lần/giây sẽ kéo theo cả cây React cha render lại, gây giật lag cho canvas/WebGL/JSXGraph. Đồng thời, học sinh làm thí nghiệm rất hay kéo "quá tay" làm hình biến mất khỏi khung nhìn và cần nút **"Đặt lại ban đầu" (Reset)** đáng tin cậy.
- **Cách PhET giải quyết** (`axon/js/Property.ts#L13-L68`, `DerivedProperty.ts#L56-L145`):
  Đóng gói mỗi đại lượng thành đối tượng `Property<T>`:
  1. Giữ `initialValue` ngay từ lúc tạo; gọi `reset()` là quay về đúng trạng thái gốc của bài thí nghiệm.
  2. Chỉ phát thông báo tới các `listener` thực sự đăng ký khi giá trị mới khác giá trị cũ (`areValuesEqual`).
  3. `DerivedProperty` tự động tính các đại lượng phụ thuộc (ví dụ $\Delta = b^2 - 4ac$ dẫn xuất từ 3 `Property` $a, b, c$) mà không bao giờ bị lệch trạng thái.
- **Pseudo-code TỰ VIẾT**:
  ```text
  LỚP Property<T>:
    giaTriHienTai: T
    giaTriBanDau: T
    danhSachLangNghe: Set<(moi: T, cu: T) => void>

    KHOI_TAO(banDau: T):
      giaTriHienTai = banDau
      giaTriBanDau = banDau

    HÀM get() -> T:
      TRẢ_VỀ giaTriHienTai

    HÀM set(moi: T):
      NẾU moi === giaTriHienTai: KẾT_THÚC
      cu = giaTriHienTai
      giaTriHienTai = moi
      VỚI MỖI fn TRONG danhSachLangNghe:
        fn(moi, cu)

    HÀM subscribe(fn, goiNgay = ĐÚNG) -> HamHuyDangKy:
      danhSachLangNghe.add(fn)
      NẾU goiNgay: fn(giaTriHienTai, giaTriHienTai)
      TRẢ_VỀ () => danhSachLangNghe.delete(fn)

    HÀM reset():
      set(giaTriBanDau)
  ```
- **Cách áp dụng vào MathLab VN**:
  Ở GĐ1, ta tự xây dựng gói nhẹ `frontend/src/core/property/` (`Property<T>`, `DerivedProperty<T>`, hook cầu nối `useProperty(prop)` dùng `useSyncExternalStore` của React 18). Nhờ đó:
  - Các Engine Adapter (JSXGraph, Three.js) lắng nghe trực tiếp `Property.subscribe(...)` để vẽ lại ở 60fps mà **không ép toàn bộ cây giao diện React render lại**.
  - Mọi bài thí nghiệm đều có nút **"Đặt lại thí nghiệm"** gọi `model.resetAll()` khôi phục sạch sẽ toàn bộ tham số!
  - Chế độ trình chiếu WebSocket (GĐ6) chỉ cần đồng bộ gói `{ paramName, value }` vào `Property` phía máy học sinh.

---

### Kỹ thuật 2: Tách biệt nghiêm ngặt Model – View qua `ModelViewTransform`

- **Vấn đề**: Nếu trộn lẫn tọa độ pixel màn hình vào công thức toán (ví dụ: lưu chiều dài cạnh hình hộp là `180px` thay vì `3 cm`), việc chấm điểm tự động, lưu bài lên server hoặc hiển thị trên màn hình điện thoại nhỏ sẽ sai lệch hoàn toàn.
- **Cách PhET giải quyết** (`example-sim/js/magnets/model/MagnetsModel.ts`, `MagnetsScreenView.ts#L36-L59`):
  - **Model** chỉ tính trên đơn vị toán học/vật lý chuẩn (`cm`, `rad`, tọa độ Đề-các), hoàn toàn chạy được trong môi trường Node/Vitest không cần DOM.
  - **View** chỉ đọc `Model`, dùng `ModelViewTransform` để đổi sang tọa độ hiển thị, và chỉ tác động ngược vào `Model` thông qua việc gọi `property.set(...)` hoặc các hành động chuẩn của Model.
- **Pseudo-code TỰ VIẾT**:
  ```text
  GIAO_DIỆN SimulationModel<TState>:
    docTrangThaiChup(): TState      // phục vụ lưu bài / chấm điểm tự động
    datLaiBanDau(): void            // nút Reset All

  // View tuyệt đối không tự sửa biến nội bộ của Model ngoài các Property được phép mở khóa
  ```
- **Cách áp dụng vào MathLab VN**:
  Áp dụng xuyên suốt cho cả 5 Engine Adapter (`Graph2D`, `Geometry2D`, `Solid3D`, `Statistics`, `Probability`): trạng thái toán học (`getState()`) dùng để kiểm tra điều kiện qua "cổng" ở bước Thử nghiệm / Quan sát là số liệu chuẩn của Model, độc lập với độ phân giải màn hình thiết bị học sinh.

---

### Kỹ thuật 3: Mô hình diện tích chia vách (`PartitionedArea`) cho Hằng đẳng thức Đại số

- **Vấn đề**: Học sinh lớp 8 thường mắc sai lầm kinh điển $(a + b)^2 = a^2 + b^2$ (quên mất $2ab$) vì chỉ học thuộc lòng quy tắc nhân đa thức khô khan mà không thấy ý nghĩa hình học.
- **Cách PhET giải quyết** (`area-model-common/js/common/model/Area.js#L51-L108`, `PartitionedArea.js#L14-L35`):
  Biểu diễn hai nhân tử là chiều rộng và chiều cao của một hình chữ nhật lớn, mỗi chiều chia thành các phân đoạn (`Partition`, ví dụ đoạn $a$ và đoạn $b$). Giao của vách ngang $i$ và vách dọc $j$ sinh ra ô con `PartitionedArea(i, j)` có diện tích riêng `horizontalSize * verticalSize`, còn diện tích toàn phần là `DerivedProperty` tổng hợp. Khi kéo vách ngăn đổi tỉ lệ $a$ và $b$, học sinh thấy rõ hai hình chữ nhật con diện tích $ab$ xuất hiện bên cạnh hình vuông $a^2$ và $b^2$.
- **Pseudo-code TỰ VIẾT**:
  ```text
  HÀM taoMoHinhDienTich(phanDoanNgang[], phanDoanDoc[]):
    cacOCon = []
    VỚI MỖI ngang TRONG phanDoanNgang:
      VỚI MỖI doc TRONG phanDoanDoc:
        cacOCon.push({
          nhanRong: ngang.bieuThuc,
          nhanCao: doc.bieuThuc,
          dienTichSo: ngang.doDai * doc.doDai,
          dienTichDaiSo: nhanDonThuc(ngang.bieuThuc, doc.bieuThuc)
        })
    tongDienTich = tong(phanDoanNgang.doDai) * tong(phanDoanDoc.doDai)
    TRẢ_VỀ { cacOCon, tongDienTich }
  ```
- **Cách áp dụng vào MathLab VN**:
  Ở GĐ5 (Mô phỏng thực nghiệm Đại số lớp 8 – Chương Hằng đẳng thức đáng nhớ GDPT 2018), ta xây dựng mô phỏng ghép hình diện tích cho $(a+b)^2$, $(a-b)^2$ và $a^2 - b^2 = (a-b)(a+b)$ dựa trên ý tưởng vách chia động này.

---

### Kỹ thuật 4: Bộ sinh số giả ngẫu nhiên có hạt giống (`Seeded PRNG`) để tái lập thí nghiệm

- **Vấn đề**: Trong bài thí nghiệm tung đồng xu / xúc xắc 10.000 lần (Toán 6–8), nếu dùng `Math.random()`, giáo viên trình chiếu hoặc chấm lại bài nộp của học sinh sẽ ra dãy kết quả khác hẳn, và không thể viết unit test tất định cho `ProbabilityAdapter`.
- **Cách PhET giải quyết** (`dot/js/Random.ts#L29-L180`):
  Tạo lớp `Random` nhận `seed` tùy chọn, đóng gói trạng thái nội bộ và theo dõi `numberOfCalls` mà không ghi đè `Math.random` toàn cục.
- **Pseudo-code TỰ VIẾT** (dùng thuật toán `Mulberry32` 32-bit gọn nhẹ tự cài đặt, không cần thư viện ngoài):
  ```text
  LỚP SeededRandom:
    state: uint32

    KHOI_TAO(seed: uint32):
      state = seed >>> 0

    HÀM nextFloat01() -> float: // trả về số thực phân bố đều trong [0, 1)
      state = (state + 0x6D2B79F5) >>> 0
      t = imul32(state XOR (state >>> 15), 1 OR state)
      t = (t + imul32(t XOR (t >>> 7), 61 OR t)) XOR t
      TRẢ_VỀ ((t XOR (t >>> 14)) >>> 0) / 4294967296

    HÀM nextInt(min, max) -> int:
      TRẢ_VỀ min + phanNguyen(nextFloat01() * (max - min + 1))
  ```
- **Cách áp dụng vào MathLab VN**:
  Tự cài đặt `SeededRandom` (Mulberry32) ở GĐ5 cho `ProbabilityAdapter`. Mỗi lần học sinh bấm tung xúc xắc sẽ lưu kèm `seed` vào dữ liệu bài nộp để giáo viên và hệ thống chấm tự động tái tạo chính xác 100% chuỗi kết quả!

---

## 4. Hạn chế đối với học sinh THCS Việt Nam

1. **Mỗi mô phỏng là một "ốc đảo" đóng cứng**: Giáo viên và học sinh Việt Nam không thể tự sửa đề, tự thêm câu hỏi hay tự tạo bài thí nghiệm mới trên PhET; PhET lại vừa đóng kho mã nguồn monorepo mới của các mô phỏng.
2. **Không có quy trình thí nghiệm có "cổng" (gated inquiry) ngay trong phần mềm**: Học sinh mở PhET thường bấm kéo ngẫu nhiên như chơi game vài giây rồi thoát, thiếu bước buộc suy nghĩ **Dự đoán** trước khi **Thử nghiệm** và đối chiếu để rút ra **Kết luận**.
3. **Thiếu hệ thống lớp học, giao bài và thống kê nhận thức sai lầm miễn phí**: Tính năng PhET-iO thu thập dữ liệu chi tiết là bản thương mại trả phí cao, không phù hợp đại trà cho trường công lập Việt Nam.
4. **Độ phủ Toán THCS GDPT 2018 chưa đầy đủ**: PhET rất mạnh về Vật lý/Hóa học nhưng thiếu nhiều mảng trọng tâm của Toán 6–9 Việt Nam như Hình học phẳng chứng minh/đo đạc (phân giác, trung trực, góc nội tiếp) và Hình học không gian trực quan (lăng trụ đứng tam giác, chóp tam giác đều, chóp tứ giác đều lớp 7–8).

---

## 5. Kỹ thuật đã áp dụng
- **GĐ5 – Số giả ngẫu nhiên có hạt giống:** [`SeededRandom.ts`](../../frontend/src/core/random/SeededRandom.ts), dùng trong [`RepeatedTrial.ts`](../../frontend/src/core/probability/RepeatedTrial.ts). Đề để trống hạt giống thì mỗi em có một hạt giống riêng, được gửi kèm bài nộp.
- **GĐ5 – Mô hình diện tích cho (a + b)²:** [`AlgebraAdapter.ts`](../../frontend/src/features/algebra/AlgebraAdapter.ts). Chỉ học ý tưởng chia hình chữ nhật; thêm thao tác tách rời các mảnh.
- **GĐ7 – Vùng chạm lớn hơn nét vẽ:** PhET tách vùng chạm khỏi hình vẽ bằng thuộc tính `touchArea` (`_refs/phetsims/scenery/js/nodes/Node.ts#L299`). MathLab VN áp dụng ý đó bằng CSS: nút cao tối thiểu 44 px ([`ui.ts`](../../frontend/src/features/ui.ts)) và thanh trượt được nới vùng chạm trên màn hình cảm ứng ([`index.css`](../../frontend/src/index.css)), nét vẽ giữ nguyên.
