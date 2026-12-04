# Nghiên cứu Mafs (`github.com/stevenpetryk/mafs`)

## 1. Tổng quan

| Thuộc tính | Chi tiết |
|---|---|
| **Mục đích** | Bộ React components khai báo (declarative) giúp xây dựng các minh họa toán học 2D tương tác, gọn nhẹ và thẩm mỹ cao. |
| **Tác giả** | Steven Petryk. |
| **Ngôn ngữ** | TypeScript + React + SVG + CSS Custom Properties (`v0.21.0`). |
| **Giấy phép** | **`MIT`** (`package.json#L4`). |
| **Hình thức sử dụng** | **THAM KHẢO** (đọc mã nguồn để học cách thiết kế API React cho toán học, kỹ thuật ràng buộc điểm kéo bằng hàm chiếu và cách quản lý ma trận biến đổi tọa độ; **không sao chép mã nguồn**). |

---

## 2. Kiến trúc và các file/lớp quan trọng

### 2.1. Sơ đồ kiến trúc

```mermaid
flowchart TD
    MafsView["<Mafs> & MafsCanvas (src/view/Mafs.tsx)"]
    CoordCtx["CoordinateContext & SpanContext (src/context/)"]
    TransCtx["TransformContext: viewTransform & userTransform"]
    Camera["useCamera + @use-gesture/react (src/gestures/useCamera.tsx)"]
    Display["Display Components: Coordinates, Plot.OfX, Line, Circle, Polygon"]
    Movable["useMovablePoint & useMovable (src/interaction/)"]
    PlotUtils["sample() Adaptive Subdivision (src/display/Plot/PlotUtils.tsx)"]

    MafsView -->|"tính viewBox & ma trận tỷ lệ"| CoordCtx
    MafsView -->|"cung cấp ma trận Toán ↔ Pixel"| TransCtx
    Camera -->|"pan / zoom"| MafsView
    TransCtx --> Display
    TransCtx --> Movable
    Display -->|"lấy mẫu đồ thị"| PlotUtils
    Movable -->|"constrain(pos) -> newPos"| MafsView
```

### 2.2. Các file và lớp cốt lõi trong `_refs/mafs`

- **`_refs/mafs/src/view/Mafs.tsx`**: Component gốc `<Mafs>` và `MafsCanvas` (dòng `119`), tự động đo kích thước khung chứa qua `ResizeObserver`, giữ tỷ lệ khung hình thực (`preserveAspectRatio = "contain"` dòng `153`, đảm bảo đường tròn không bị méo thành elip!) và cung cấp ma trận biến đổi qua Context.
- **`_refs/mafs/src/context/TransformContext.tsx`**: Tách bạch hai ma trận $3 \times 3$: `userTransform` (phép dời hình/quay trong không gian toán) và `viewTransform` (ánh xạ không gian toán sang không gian pixel màn hình, đảo dấu trục $Oy$).
- **`_refs/mafs/src/interaction/useMovablePoint.tsx` & `useMovable.tsx`**: Hook React cực kỳ thanh lịch quản lý điểm kéo thả có ràng buộc (`constrain?: "horizontal" | "vertical" | ((p: Vector2) => Vector2)`) đồng thời hỗ trợ điều khiển bằng **bàn phím** (phím mũi tên + `Shift`/`Alt` để tinh chỉnh bước nhảy, dòng `38-79` trong `useMovable.tsx`).
- **`_refs/mafs/src/display/Plot/PlotUtils.tsx`**: Hàm `sample()` tổng quát (dòng `38-79`) dùng kỹ thuật băm giả ngẫu nhiên `cheapHash` trong khoảng $[0.4, 0.6]$ để chia nhỏ miền vẽ đồ thị mà không gặp hiện tượng răng cưa cộng hưởng (aliasing).
- **`_refs/mafs/src/vec.ts`**: Thư viện đại số tuyến tính 2D tối giản (vector 2 chiều và ma trận affine phẳng 6 phần tử).

---

## 3. Các kỹ thuật đáng học

### Kỹ thuật 1: Ràng buộc điểm kéo thả bằng Hàm chiếu (Constraint Projection Function)

- **Vấn đề**: Học sinh kéo một điểm trên mặt phẳng nhưng đề bài yêu cầu điểm đó chỉ được phép trượt trên trục hoành, trượt trên đường tròn $(O; R)$, hoặc nhảy theo lưới tọa độ nguyên (snap-to-grid) để khám phá tọa độ đỉnh. Nếu kiểm tra bằng hàng loạt câu lệnh `if/else` cứng trong sự kiện chuột sẽ rất rối và khó mở rộng.
- **Cách Mafs giải quyết** (`src/interaction/useMovablePoint.tsx#L6-L50`, `useMovable.tsx#L80-L89`):
  Mọi ràng buộc hình học đều quy về một **hàm toán học thuần túy** `constrain: (attemptedPos: Point2D) => Point2D`:
  - Trượt ngang: `([x, _y]) => [x, y0]`
  - Bắt dính lưới 0.5: `([x, y]) => [Math.round(x * 2) / 2, Math.round(y * 2) / 2]`
  - Trượt trên đường tròn tâm $O$, bán kính $R$: chiếu xuyên tâm điểm con trỏ lên vành đường tròn.
  Bộ xử lý kéo thả chỉ việc đổi pixel sang tọa độ toán `rawMathPos`, rồi gọi `validPos = constrain(rawMathPos)`.
- **Pseudo-code TỰ VIẾT**:
  ```text
  KIỂU HamRangBuoc = (diemThu: Diem2D) => Diem2D

  // Các bộ tạo hàm ràng buộc (Constraint Factories)
  HÀM rangBuocLuoi(buocLuoi):
    TRẢ_VỀ (p) => ({
      x: lamTron(p.x / buocLuoi) * buocLuoi,
      y: lamTron(p.y / buocLuoi) * buocLuoi
    })

  HÀM rangBuocTrenDoanThang(A, B):
    TRẢ_VỀ (p) => {
      u = vector(A, B)
      t = tichVoHuong(vector(A, p), u) / binhPhuongDoDai(u)
      tGioiHan = gioiHanTrongDoan(t, 0, 1) // ép nằm giữa A và B
      TRẢ_VỀ A + tGioiHan * u
    }

  HÀM khiNguoiDungKeo(suKienConTro, diemGocLucCham, maTranManHinhSangToan, constrain):
    doLechToan = bienDoiVector(suKienConTro.doLechPixel, maTranManHinhSangToan)
    diemDuKien = diemGocLucCham + doLechToan
    diemHopLe = constrain(diemDuKien)
    capNhatModel(diemHopLe)
  ```
- **Cách áp dụng vào MathLab VN**:
  Trong hệ thống đối tượng của `Geometry2DAdapter` (GĐ3) và `ExperimentSpec.locks` (GĐ1/GĐ6), ta mô hình hóa ràng buộc điểm (`FREE`, `SNAP_GRID`, `ON_SEGMENT`, `ON_CIRCLE`, `LOCKED`) dưới dạng các hàm chiếu thuần túy dễ kiểm thử bằng Vitest (không cần mở trình duyệt vẫn test được logic kéo thả!).

---

### Kỹ thuật 2: Giữ tỉ lệ đẳng cự (`preserveAspectRatio`) và tách Ma trận Toán ↔ Màn hình

- **Vấn đề**: Trên màn hình điện thoại dọc ($360 \times 640$) hoặc laptop ngang ($1366 \times 768$), nếu ép miền toán $[-5, 5] \times [-5, 5]$ giãn kín khung chứa thì 1 đơn vị trục $Ox$ dài khác 1 đơn vị trục $Oy$. Hậu quả sư phạm rất nặng đối với học sinh THCS: **góc vuông nhìn thành góc nhọn/tù, hình vuông nhìn thành hình chữ nhật, đường tròn nhìn thành elip**, gây hiểu sai bản chất hình học!
- **Cách Mafs giải quyết** (`src/view/Mafs.tsx#L153-L185`):
  So sánh tỉ số khung hình vật lý `aspect = width / height` với tỉ số miền quan tâm `aoiAspect = (xMax - xMin) / (yMax - yMin)`. Trục nào hẹp hơn sẽ tự động được nới rộng đối xứng qua tâm để `scaleX === -scaleY` (đẳng cự tuyệt đối, dấu trừ ở `scaleY` vì trục $Oy$ của màn hình hướng xuống còn trục $Oy$ toán học hướng lên). Ma trận khả nghịch `inverseViewTransform` dùng ngay để đổi ngược tọa độ chạm ngón tay về tọa độ toán.
- **Pseudo-code TỰ VIẾT**:
  ```text
  HÀM tinhKhungNhinDangCu(mienYeuCau, chieuRongPx, chieuCaoPx):
    tiLeManHinh = chieuRongPx / chieuCaoPx
    rongToan = mienYeuCau.xMax - mienYeuCau.xMin
    caoToan  = mienYeuCau.yMax - mienYeuCau.yMin
    tiLeToan = rongToan / caoToan

    NẾU tiLeToan > tiLeManHinh:
      // Màn hình cao hơn -> mở rộng trục Oy đối xứng qua tâm
      tamY = (mienYeuCau.yMin + mienYeuCau.yMax) / 2
      banRongY = (rongToan / tiLeManHinh) / 2
      yMin = tamY - banRongY; yMax = tamY + banRongY
      xMin = mienYeuCau.xMin; xMax = mienYeuCau.xMax
    NGƯỢC_LẠI:
      // Màn hình rộng hơn -> mở rộng trục Ox đối xứng qua tâm
      tamX = (mienYeuCau.xMin + mienYeuCau.xMax) / 2
      banRongX = (caoToan * tiLeManHinh) / 2
      xMin = tamX - banRongX; xMax = tamX + banRongX
      yMin = mienYeuCau.yMin; yMax = mienYeuCau.yMax

    TRẢ_VỀ { xMin, xMax, yMin, yMax }
  ```
- **Cách áp dụng vào MathLab VN**:
  Mặc định bật chế độ tỉ lệ trục $1:1$ (`keepAspectRatio: true`) cho mọi bài Hình học phẳng và các bài Đồ thị hàm số cần quan sát góc tạo bởi đường thẳng $y = ax + b$ với trục $Ox$ (Toán 8–9), chỉ cho phép tắt tỉ lệ $1:1$ ở các bài đồ thị thực tế có đơn vị hai trục khác nhau (ví dụ: thời gian – quãng đường $s = vt$ từ 0 đến 200 km).

---

### Kỹ thuật 3: Chia điểm lấy mẫu lệch tâm giả ngẫu nhiên (Jittered Midpoint Subdivision)

- **Vấn đề**: Nếu chia đôi chính xác tại điểm giữa $t = 0.5$ ở mọi bước đệ quy, các hàm tuần hoàn có chu kỳ trùng lũy thừa của 2 như $y = \sin(2\pi x)$ trên $[-2, 2]$ sẽ cho $f(x_{\text{trái}}) = f(x_{\text{giữa}}) = f(x_{\text{phải}}) = 0$. Bộ kiểm tra độ thẳng tưởng nhầm hàm số là đường thẳng $y = 0$ và dừng đệ quy sớm!
- **Cách Mafs giải quyết** (`src/display/Plot/PlotUtils.tsx#L26-L74`):
  Thay vì lấy $t = 0.5$ cố định, Mafs dùng hàm băm tất định `cheapHash(min, max)` trả về $t \in [0.4, 0.6]$ (vẫn gần trung điểm, hoàn toàn tất định không bị rung hình khi vẽ lại, nhưng phá vỡ cộng hưởng chu kỳ bậc 2) kết hợp độ sâu tối thiểu `minDepth`.
- **Pseudo-code TỰ VIẾT**:
  ```text
  HÀM heSoChiaTatDinh(a, b):
    // Băm tất định vào khoảng [0.45, 0.55] để tránh cộng hưởng hàm tuần hoàn
    giaTriSin = sin(a * 12.9898 + b * 78.233) * 43758.5453
    phanLe = giaTriSin - phanNguyen(giaTriSin)
    TRẢ_VỀ 0.45 + 0.10 * phanLe
  ```
- **Cách áp dụng vào MathLab VN**:
  Áp dụng kỹ thuật lấy mẫu lệch tâm tất định này cho bộ tìm giao điểm số học (`findIntersections`) trên miền hiển thị ở GĐ2 để không bỏ sót nghiệm của các hàm tuần hoàn hoặc hàm đối xứng chẵn/lẻ.

---

## 4. Hạn chế đối với học sinh THCS Việt Nam

1. **Không có hệ thống dựng hình Euclid phụ thuộc nhau**: Mafs hướng tới lập trình viên viết JSX trực tiếp; không có khái niệm dựng tia phân giác, đường trung trực, tiếp tuyến hay lịch sử dựng hình cho giáo viên/học sinh kéo thả không cần code.
2. **Thuần SVG qua vòng đời React**: Khi có hàng trăm đối tượng động hoặc hiệu ứng để lại vết (`trace`) gồm hàng nghìn điểm, việc render từng thẻ SVG qua React state dễ gây giật trên máy tính phòng tin học cấu hình thấp. (Do đó MathLab VN chọn JSXGraph làm lớp vẽ cho 2D thay vì dùng Mafs làm thư viện).
3. **Không xử lý đứt nét tại tiệm cận đứng mạnh bằng JSXGraph**: `sampleParametric` trong `PlotUtils.tsx#L93-L96` chỉ nối chuỗi `"L "` qua các điểm hữu hạn, nên với $y = \frac{1}{x}$ rất dễ vẽ một đoạn thẳng nối từ $-\infty$ vọt lên $+\infty$.

---

## 5. Kỹ thuật đã áp dụng
- **GĐ3 – Ràng buộc điểm kéo bằng hàm thuần túy:** [`constraints.ts`](../../frontend/src/core/geometry/constraints.ts). Lưu vị trí tương đối trên đường để điểm không bị trôi khi chính đường đó di chuyển.
