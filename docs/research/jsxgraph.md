# Nghiên cứu JSXGraph (`github.com/jsxgraph/jsxgraph`)

## 1. Tổng quan

| Thuộc tính | Chi tiết |
|---|---|
| **Mục đích** | Thư viện hình học động (Dynamic Geometry), vẽ đồ thị hàm số và trực quan hóa toán học tương tác trên trình duyệt (không phụ thuộc framework ngoài). |
| **Đơn vị phát triển** | Đại học Bayreuth (Đức) – Alfred Wassermann, Michael Gerhäuser và cộng sự. |
| **Ngôn ngữ** | JavaScript thuần (ES6 modules) kèm khai báo kiểu TypeScript (`src/index.d.ts`). Phiên bản khảo sát: `1.14.3`. |
| **Giấy phép** | Dual-license: **`MIT OR LGPL-3.0-or-later`** (khai báo tại `package.json#L38`). MathLab VN sử dụng theo nhánh **MIT**. |
| **Hình thức sử dụng** | **THƯ VIỆN** (cài qua npm làm lớp vẽ 2D cho `Graph2DAdapter` và `Geometry2DAdapter`) + **ĐỌC MÃ NGUỒN** để học thuật toán đồ thị phụ thuộc và lấy mẫu thích ứng. |

---

## 2. Kiến trúc và các file/lớp quan trọng

### 2.1. Sơ đồ kiến trúc

```mermaid
flowchart TD
    Board["JXG.Board (src/base/board.js)"]
    Coords["JXG.Coords (src/base/coords.js)"]
    Elem["JXG.GeometryElement (src/base/element.js)"]
    Prim["Đối tượng cơ sở: Point, Line, Circle, Polygon, Curve"]
    Plot["JXG.Math.Plot (src/math/plot.js)"]
    GeomMath["JXG.Math.Geometry (src/math/geometry.js)"]
    Renderer["JXG.AbstractRenderer (src/renderer/abstract.js)"]
    SVGRend["SVGRenderer (src/renderer/svg.js)"]
    CanvasRend["CanvasRenderer (src/renderer/canvas.js)"]

    Board -->|"quản lý objectsList & sự kiện kéo thả"| Elem
    Elem -->|"lưu hệ tọa độ đồng nhất [z, x, y]"| Coords
    Elem <-->|"parents / childElements / descendants"| Prim
    Prim -->|"tính mẫu đường cong"| Plot
    Prim -->|"tính giao điểm, góc, phép chiếu"| GeomMath
    Board -->|"updateRenderer()"| Renderer
    Renderer --> SVGRend
    Renderer --> CanvasRend
```

### 2.2. Các file và lớp cốt lõi trong `_refs/jsxgraph`

- **`_refs/jsxgraph/src/base/board.js`**: Lớp trung tâm `JXG.Board` quản lý vùng vẽ, hệ trục, bắt sự kiện con trỏ/cảm ứng (`initMoveObject` dòng `1399`, `moveObject` dòng `1527`), gom cập nhật theo lô (`suspendUpdate` dòng `6522`, `unsuspendUpdate` dòng `6533`) và vòng lặp cập nhật toàn cục (`prepareUpdate` dòng `5995`, `updateElements` dòng `6048`, `update` dòng `6334`).
- **`_refs/jsxgraph/src/base/element.js`**: Lớp cơ sở `JXG.GeometryElement` chứa các cấu trúc liên kết phụ thuộc: `childElements` (dòng `87`), `descendants` (dòng `144`), `ancestors` (dòng `150`), phương thức `addChild` (dòng `386`), `addDescendants` (dòng `425`) và `addParents` (dòng `478`).
- **`_refs/jsxgraph/src/base/coords.js`**: Lớp `JXG.Coords` biểu diễn tọa độ đồng nhất (homogeneous coordinates) `[z, x, y]` và chuyển đổi hai chiều giữa tọa độ toán học (`usrCoords`) và tọa độ màn hình pixel (`scrCoords`).
- **`_refs/jsxgraph/src/base/point.js`, `line.js`, `circle.js`, `polygon.js`, `curve.js`**: Các đối tượng hình học kế thừa `GeometryElement`, định nghĩa hàm `update()` riêng và ràng buộc trượt (`makeGlider` cho điểm nằm trên đường/đường tròn).
- **`_refs/jsxgraph/src/math/plot.js`**: Thuật toán vẽ đồ thị hàm số thích ứng đệ quy `_plotRecursive_v2` (dòng `551`) và `updateParametricCurve_v2` (dòng `641`), xử lý điểm gián đoạn (`isJump`), điểm nhọn (`isCusp`) và miền không xác định (`_borderCase` dòng `416`).
- **`_refs/jsxgraph/src/renderer/svg.js` & `canvas.js`**: Tách hoàn toàn logic toán khỏi DOM/Canvas. Mặc định dùng SVG để dễ gắn sự kiện và sắc nét ở mọi mức thu phóng; có thể chuyển sang Canvas khi số lượng phần tử lớn.

---

## 3. Các kỹ thuật đáng học

### Kỹ thuật 1: Đồ thị phụ thuộc (Dependency Graph) và cập nhật theo thứ tự dựng hình

- **Vấn đề**: Trong hình học động, khi học sinh kéo đỉnh $A$ của $\triangle ABC$, trung điểm $M$ của $AB$, đường trung tuyến $CM$ và trọng tâm $G$ đều phải tự động tính lại. Nếu tính $G$ trước khi $M$ cập nhật, hình sẽ bị trễ một khung hình hoặc sai lệch tọa độ.
- **Cách JSXGraph giải quyết**:
  1. Mỗi `GeometryElement` lưu `parents` (danh sách ID cha), `childElements` (con trực tiếp) và bao đóng bắc cầu `ancestors` / `descendants` ngay lúc gọi `parent.addChild(child)` (`element.js#L386-L417`).
  2. Mảng `board.objectsList` lưu các đối tượng theo thứ tự khởi tạo (vốn đã là một thứ tự tô-pô hợp lệ nếu không định nghĩa lại vòng lặp).
  3. Khi kéo một phần tử, `board.update(drag)` chạy 3 pha tách biệt: `prepareUpdate()` gắn cờ `needsUpdate = true` (`board.js#L5995`), `updateElements()` duyệt tuần tự `objectsList` gọi `pEl.update()` (`board.js#L6048`), rồi cuối cùng mới gọi `updateRenderer()` một lần duy nhất để cập nhật SVG DOM.
- **Pseudo-code TỰ VIẾT**:
  ```text
  LỚP DependencyGraph:
    nodes: Map<NodeId, GeometryNode>
    childrenOf: Map<NodeId, Set<NodeId>>

    HÀM themDoiTuong(node):
      KIỂM_TRA không tạo chu trình từ node.parents tới node.id
      nodes.put(node.id, node)
      VỚI MỖI parentId TRONG node.parents:
        childrenOf.get(parentId).add(node.id)

    HÀM capNhatKhiKeo(changedIds):
      // Bước 1: Tìm tập con cháu bị ảnh hưởng bằng BFS/DFS
      affected = tapHopRong()
      hangDoi = saoChep(changedIds)
      TRONG KHI hangDoi không rỗng:
        u = hangDoi.popFirst()
        VỚI MỖI v TRONG childrenOf.get(u):
          NẾU v chưa có trong affected:
            affected.add(v)
            hangDoi.push(v)

      // Bước 2: Sắp xếp tô-pô (Kahn's algorithm) chỉ trên tập affected
      thuTu = sapXepTopo(affected, childrenOf)

      // Bước 3: Tính lại tọa độ mô hình trước, vẽ lại màn hình sau
      VỚI MỖI id TRONG thuTu:
        nodes.get(id).recompute(nodes)
      renderer.flushBatch(thuTu)
  ```
- **Cách áp dụng vào MathLab VN**:
  Trong GĐ3, ta **tự viết module `DependencyGraph`** bằng TypeScript thuần ở tầng Model của MathLab VN (kiểm tra chu trình, sắp xếp tô-pô chỉ trên nhánh con bị ảnh hưởng thay vì duyệt toàn bộ `objectsList` như JSXGraph), có đầy đủ unit test bằng Vitest. JSXGraph chỉ nhận tọa độ cuối cùng để vẽ lên SVG (kèm `board.suspendUpdate()` / `unsuspendUpdate()`). Nhờ vậy học sinh dự thi KHKT có thể tự tin giải thích thuật toán Kahn/DFS sắp xếp tô-pô trước ban giám khảo.

---

### Kỹ thuật 2: Vẽ đồ thị hàm số thích ứng (Adaptive Recursive Function Plotting)

- **Vấn đề**: Nếu vẽ hàm số $y = f(x)$ bằng cách chia đều đoạn $[x_{\min}, x_{\max}]$ thành $N$ điểm cố định:
  - $N$ nhỏ: đỉnh parabol $y = ax^2$ bị gãy khúc, đồ thị $y = \frac{1}{x}$ nối nhầm một đường thẳng đứng cắt qua tiệm cận $x = 0$.
  - $N$ lớn: tốn CPU trên điện thoại yếu khi kéo thanh trượt tham số $a, b$ liên tục ở 60fps.
- **Cách JSXGraph giải quyết** (`src/math/plot.js#L551-L631`):
  Đệ quy chia đôi đoạn $[t_a, t_b]$ tại trung điểm $t_c = (t_a + t_b)/2$, đổi sang tọa độ màn hình `scrCoords` rồi tính khoảng cách từ điểm thực $c$ tới đoạn thẳng $ab$ (`_triangleDists`).
  - Nếu khoảng cách nhỏ hơn ngưỡng pixel `delta` (`isSmooth`), dừng chia để tiết kiệm điểm.
  - Nếu phát hiện bước nhảy tiệm cận (`isJump`: cạnh bên lớn hơn `0.99 * d_ab` hoặc `Infinity`/`NaN`), chèn điểm ngắt `[NaN, NaN]` để ngắt nét SVG path, không nối xuyên qua tiệm cận!
  - Nếu phát hiện điểm nhọn (`isCusp`, ví dụ $y = |x|$), ép chia sâu thêm để đỉnh nhọn không bị tù.
- **Pseudo-code TỰ VIẾT**:
  ```text
  HÀM layMauThichUng(f, xTrai, xPhai, doSauConLai, saiSoPixelChoPhep):
    pTrai = sangToaDoManHinh(xTrai, f(xTrai))
    pPhai = sangToaDoManHinh(xPhai, f(xPhai))
    xGiua = (xTrai + xPhai) / 2
    pGiua = sangToaDoManHinh(xGiua, f(xGiua))

    NẾU khôngHợpLệ(pGiua) HOẶC nhayTiemCan(pTrai, pGiua, pPhai):
      NẾU doSauConLai <= 0:
        TRẢ_VỀ [DIEM_NGAT_NET] // tách nhánh đồ thị tại tiệm cận đứng
      TRẢ_VỀ layMauThichUng(f, xTrai, xGiua, doSauConLai - 1, saiSoPixelChoPhep)
           + [DIEM_NGAT_NET]
           + layMauThichUng(f, xGiua, xPhai, doSauConLai - 1, saiSoPixelChoPhep)

    doLech = khoangCachDiemDenDoanThang(pGiua, pTrai, pPhai)
    NẾU doLech < saiSoPixelChoPhep HOẶC doSauConLai <= 0:
      TRẢ_VỀ [pTrai, pPhai]

    nhanhTrai = layMauThichUng(f, xTrai, xGiua, doSauConLai - 1, saiSoPixelChoPhep)
    nhanhPhai = layMauThichUng(f, xGiua, xPhai, doSauConLai - 1, saiSoPixelChoPhep)
    TRẢ_VỀ ghepKhongTrungDiemGiua(nhanhTrai, nhanhPhai)
  ```
- **Cách áp dụng vào MathLab VN**:
  Ở `Graph2DAdapter` (GĐ2), ta kết hợp parser biểu thức an toàn của `math.js` (biên dịch một lần `math.compile(expr)` khi biểu thức đổi, sau đó chỉ gọi `compiled.evaluate({ x, ...params })`) với cơ chế vẽ đường cong của JSXGraph, giúp đồ thị bậc nhất, bậc hai ($y = ax^2$ lớp 9) và phân thức ($y = \frac{a}{x}$) vừa mượt trên điện thoại yếu vừa ngắt đúng tiệm cận.

---

### Kỹ thuật 3: Gom cập nhật theo lô (`suspendUpdate` / `unsuspendUpdate`) và làm mượt cảm ứng

- **Vấn đề**: Khi một thanh trượt tham số thay đổi làm cập nhật 5 đồ thị và 4 giao điểm cùng lúc, nếu mỗi lệnh sửa thuộc tính kích hoạt một lần tính lại và vẽ lại DOM thì tốc độ khung hình sụt giảm nghiêm trọng. Ngoài ra, trên màn hình cảm ứng điện thoại, ngón tay học sinh che khuất điểm nhỏ nên rất khó chạm trúng.
- **Cách JSXGraph giải quyết**:
  - Cung cấp cặp `board.suspendUpdate()` và `board.unsuspendUpdate()` (`board.js#L6522-L6545`) dùng biến đếm lồng nhau `isSuspendedUpdate`: mọi thay đổi bên trong khối chỉ đánh dấu bẩn, chỉ khi mở khóa ngoài cùng mới gọi `update()` một lần.
  - Phân biệt vùng bắt chạm theo thiết bị (`options.js` – `precision.touch` mặc định ~30px lớn gấp 3–4 lần `precision.mouse`) và lưu độ lệch kéo `drag_dx`, `drag_dy` (`board.js#L399-L406`) để tâm điểm không bị "giật" về đầu ngón tay khi vừa chạm.
- **Pseudo-code TỰ VIẾT**:
  ```text
  LỚP BatchUpdater:
    suspendDepth = 0
    isDirty = SAI

    HÀM batch(congViec):
      suspendDepth += 1
      THỬ:
        congViec()
        isDirty = ĐÚNG
      CUỐI_CÙNG:
        suspendDepth -= 1
        NẾU suspendDepth == 0 VÀ isDirty:
          isDirty = SAI
          thucThiCapNhatToanCuc()
  ```
- **Cách áp dụng vào MathLab VN**:
  Mọi thao tác `EngineAdapter.update(params)` trong MathLab VN đều bọc trong `board.suspendUpdate()` → cập nhật trạng thái → `board.unsuspendUpdate()`, đồng thời cấu hình bán kính vùng chạm cảm ứng lớn (`touch: 28px`) cho học sinh dùng điện thoại Android tầm trung.

---

## 4. Hạn chế đối với học sinh THCS Việt Nam

1. **Chỉ là thư viện cấp thấp, không có khung sư phạm**: JSXGraph không có khái niệm bài học, câu hỏi kiểm tra hay quy trình khám phá 4 bước (Dự đoán → Thử nghiệm → Quan sát → Kết luận), cũng không có quản lý lớp học hay chấm bài.
2. **API mệnh lệnh (Imperative) và nhiều tùy chọn phức tạp**: Viết trực tiếp JSXGraph trong component React dễ gây rò rỉ bộ nhớ (quên `JXG.JSXGraph.freeBoard`) hoặc xung đột vòng đời render của React nếu không bọc qua lớp Adapter chuẩn.
3. **Ký hiệu mặc định theo chuẩn Âu – Mỹ**: Dấu thập phân mặc định là dấu chấm, tên góc/cung và nhãn công cụ chưa Việt hóa theo thuật ngữ SGK GDPT 2018 (ví dụ: góc $\widehat{ABC}$, đường trung trực, tia phân giác).
4. **Hỗ trợ 3D hạn chế**: Module `src/3d/` chỉ là phép chiếu 3D lên mặt phẳng 2D SVG, không hỗ trợ ánh sáng vật lý, cắt mặt hay hoạt ảnh trải hình (net unfolding) mượt mà như WebGL/Three.js.

---

## 5. Kỹ thuật đã áp dụng
- **GĐ3 – Cập nhật theo phụ thuộc khi kéo thả:** [`DependencyGraph.ts`](../../frontend/src/core/geometry/DependencyGraph.ts). Khác JSXGraph ở chỗ chỉ duyệt nhánh bị ảnh hưởng, không duyệt mọi đối tượng trên bảng.
