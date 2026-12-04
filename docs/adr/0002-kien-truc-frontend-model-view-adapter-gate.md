# ADR-0002: Kiến trúc Frontend – Lõi `Property` phản ứng, Đồ thị phụ thuộc tự viết, Engine Adapter & Cổng 4 bước

- **Trạng thái**: Đã triển khai từ GĐ1; phần hình học động (§2.2) triển khai ở GĐ3
- **Ngày**: 2026-12-02
- **Nguồn học hỏi**:
  - `phetsims/axon` (`Property.ts`, `DerivedProperty.ts`), `phetsims/example-sim` (`MagnetsModel.ts`, `MagnetsScreenView.ts`) & `phetsims/dot` (`Random.ts`)
  - `jsxgraph/jsxgraph` (`board.js`, `element.js`, `plot.js`)
  - `stevenpetryk/mafs` (`useMovablePoint.tsx`, `Mafs.tsx`, `PlotUtils.tsx`)
  - `geogebra/geogebra` (`AlgoElement.java`, `AlgorithmSet.java`, `Construction.java`)
  - `mathigon/studio` (`step.ts`, `blank.ts`) & `mathigon/euclid.js` (`polygon.ts`)

---

## 1. Bối cảnh & Vấn đề

Frontend của MathLab VN phải chạy mượt trên **máy tính phòng tin học cấu hình yếu và điện thoại cảm ứng tầm trung**, đồng thời tích hợp 5 miền toán học rất khác nhau (Đồ thị 2D, Hình phẳng động, Hình không gian 3D WebGL, Thống kê, Xác suất) bên trong cùng một quy trình sư phạm 4 bước có "cổng".

Nếu đặt toàn bộ tọa độ kéo thả vào `useState` của React, mỗi cú di ngón tay 60Hz sẽ làm render lại toàn bộ câu hỏi, công thức KaTeX và khung giao diện. Ngược lại, nếu để JSXGraph hoặc Three.js tự quản lý trạng thái ngầm, học sinh dự thi KHKT khó giải thích thuật toán lõi và `ExperimentRunner` không có giao diện thống nhất để đọc trạng thái kiểm tra qua cổng.

---

## 2. Quyết định

### 2.1. Lõi trạng thái `Model–View` dựa trên `Property<T>` (học từ PhET `axon`)
- Tự viết module `Property<T>`, `DerivedProperty<T>` và `BatchNotifier` bằng TypeScript thuần (không phụ thuộc React).
- Mỗi `Property` lưu `initialValue` để hỗ trợ nút **"Đặt lại thí nghiệm" (`reset()`)** về trạng thái chuẩn ban đầu.
- Khi cần hiển thị số liệu lên UI React (thanh trượt, bảng giá trị), kết nối qua hook `useProperty(prop)` dựa trên `React.useSyncExternalStore`. Các lớp vẽ nặng (JSXGraph, Three.js) đăng ký trực tiếp `prop.subscribe(...)` để cập nhật ở 60fps ngoài chu kỳ render React.

### 2.2. Tự viết `DependencyGraph` cho Hình học động + Dùng JSXGraph làm lớp vẽ (học từ JSXGraph, GeoGebra, Mafs)
- Tự cài đặt đồ thị phụ thuộc có hướng không chu trình (**DAG**) và thuật toán **sắp xếp tô-pô Kahn** kết hợp gom tập ảnh hưởng không trùng lặp (xử lý đúng đồ thị hình thoi $A \to M, A \to N, M \land N \to MN$ chỉ tính $MN$ đúng 1 lần – học từ `AlgorithmSet` của GeoGebra).
- Ràng buộc kéo thả điểm (`FREE`, `SNAP_GRID`, `ON_LINE`, `ON_CIRCLE`, `LOCKED`) biểu diễn bằng **hàm chiếu thuần túy** `(pos: Point2D) => Point2D` (học từ `useMovablePoint` của Mafs).
- JSXGraph (giấy phép MIT) đảm nhận lớp hiển thị SVG/Canvas, bắt chạm cảm ứng vùng rộng và vẽ đường cong hàm số thích ứng, bọc trong `suspendUpdate()` / `unsuspendUpdate()`.
- Biểu thức hàm số của người dùng tuyệt đối **không dùng `eval()`**, chỉ biên dịch một lần qua `math.compile()` của `math.js`.

### 2.3. Mẫu `EngineAdapter` đồng nhất + Tải lười (Code-Splitting) cho máy yếu
Mọi bộ mô phỏng đều cài đặt chung một hợp đồng TypeScript:
```ts
export interface EngineAdapter<TSpec = unknown, TSnapshot = unknown> {
  mount(container: HTMLElement, spec: TSpec): void;
  update(patch: Partial<Record<string, number | boolean | string>>): void;
  getState(): TSnapshot;
  reset(): void;
  destroy(): void;
}
```
- 5 cài đặt: `Graph2DAdapter`, `Geometry2DAdapter`, `Solid3DAdapter`, `StatisticsAdapter`, `ProbabilityAdapter`.
- **Tải động (`dynamic import()`)**: Thư viện nặng `three` chỉ được trình duyệt tải về khi học sinh thực sự mở bài `solid3d`, giữ dung lượng tải trang đầu cực nhẹ cho máy yếu!
- **Bổ sung GĐ5**: thêm cài đặt thứ sáu, `AlgebraAdapter` (bình phương của tổng, Pythagore, cân phương trình), vì các mô phỏng này không phải đồ thị hay phép dựng hình. Hợp đồng có thêm hàm `measure()` để ghi nhật ký thử nghiệm.
- **Bổ sung GĐ4**: không dùng `@react-three/fiber`. Adapter tự gắn hình vào một thẻ `div` nên lớp bọc React không giúp gì thêm.

### 2.4. Khung `ExperimentRunner` 4 bước có "Cổng" & `SeededRandom` (học từ Mathigon & PhET `dot`)
- Máy trạng thái 4 bước cố định: **DỰ ĐOÁN (`predict`) → THỬ NGHIỆM (`experiment`) → QUAN SÁT (`observe`) → KẾT LUẬN (`conclude`)**.
- Cổng sau **Dự đoán** mở ngay khi học sinh chốt phương án dự đoán (chưa tiết lộ đáp án đúng để học sinh tự kiểm chứng ở bước Thử nghiệm, đồng thời lưu lại dự đoán gốc cho giáo viên phân tích).
- Cổng sau **Thử nghiệm** kiểm tra trên `adapter.getState()` xem học sinh đã thực hiện đủ thao tác khám phá chưa.
- Bộ chấm đáp án số học hỗ trợ cả dấu phẩy thập phân chuẩn Việt Nam (`3,5` và `3.5`), phân số (`7/2`) và sai số `tolerance`.
- Mô phỏng xác suất dùng bộ sinh giả ngẫu nhiên có hạt giống **`Mulberry32` tự viết** để tái lập chính xác kết quả 10.000 lần tung.

---

## 3. Hệ quả

- **Ưu điểm**: Vừa đạt hiệu năng 60fps trên thiết bị yếu, vừa có chiều sâu thuật toán tự viết rõ ràng (DAG sắp xếp tô-pô, hàm chiếu ràng buộc, PRNG Mulberry32, máy trạng thái cổng POE) để học sinh bảo vệ xuất sắc tại cuộc thi KHKT.
- **Nhược điểm / Lưu ý**: Phải quản lý kỹ hàm `destroy()` trong `useEffect` cleanup để giải phóng `JXG.Board` và WebGL context khi chuyển bài.
