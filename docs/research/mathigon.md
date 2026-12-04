# Nghiên cứu Hệ sinh thái Mathigon (`textbooks`, `studio`, `euclid.js`, `fermat.js`)

## 1. Tổng quan

| Thuộc tính | Chi tiết |
|---|---|
| **Mục đích** | Nền tảng sách giáo khoa toán học tương tác ("Textbook of the Future"), dẫn dắt học sinh học qua từng bước nhỏ có kiểm tra tiến độ (gated steps), kết hợp hình ảnh trực quan và phản hồi gợi ý tức thì. |
| **Các repo đã khảo sát** | `mathigon/fermat.js` (`v1.1.24`), `mathigon/euclid.js` (`v1.2.4`), `mathigon/studio` (`v0.1.43` – engine chạy bài học có cổng), `mathigon/textbooks` (cấu trúc khóa học mẫu). |
| **Ngôn ngữ** | TypeScript, SCSS, Pug/Markdown tùy biến, Web Components (`@mathigon/boost`). |
| **Giấy phép** | - `fermat.js` & `euclid.js`: **`MIT`** (`package.json#L4`).<br>- `studio`: **`MIT AND CC-BY-SA-4.0 AND OFL-1.1`** (`package.json#L5`).<br>- `textbooks`: **`All rights reserved`** (`README.md#L123`, bản quyền nội dung thuộc Mathigon). |
| **Hình thức sử dụng** | **THAM KHẢO KIẾN TRÚC & THUẬT TOÁN** (tuyệt đối **không sao chép nội dung bài học, câu chữ, hình minh họa** từ `textbooks`; đọc mã nguồn `studio`, `euclid.js`, `fermat.js` để học cơ chế "cổng" theo mục tiêu, kiểm tra đáp án có dung sai/gợi ý tăng dần, công thức hình học phẳng và thống kê rồi tự viết lại). |

---

## 2. Kiến trúc và các file/lớp quan trọng

### 2.1. Sơ đồ kiến trúc bài học phân bước có "cổng" (Gated Steps)

```mermaid
flowchart TD
    Course["<x-course> Course Controller (studio/frontend/course.ts)"]
    Step1["<x-step id='step-1' goals='blank-0 slider-moved'> (step/step.ts)"]
    Blank["<x-blank solution='180 ± 2'> / <x-blank-mc> (blank/blank.ts)"]
    Sim["Thành phần tương tác: Slider, Geopad, Biểu đồ"]
    Scores["Tập hợp mục tiêu đã đạt: scores: Set<string>"]
    Gate{"isReady? (goals.every(g => scores.has(g)))"}
    Step2["Mở khóa <x-step id='step-2'> + lưu tiến độ"]

    Course --> Step1
    Step1 --> Blank
    Step1 --> Sim
    Blank -->|"trả lời đúng -> $step.score('blank-0')"| Scores
    Sim -->|"thao tác đủ điều kiện -> $step.score('slider-moved')"| Scores
    Scores --> Gate
    Gate -->|"Đúng"| Step2
    Gate -->|"Chưa đủ"| Step1
```

### 2.2. Các file và lớp cốt lõi trong `_refs/mathigon`

- **`_refs/mathigon/studio/frontend/components/step/step.ts`**: Trái tim của cơ chế chia bước có "cổng" (`class Step`). Mỗi bước khai báo danh sách chuỗi `goals` (dòng `53, 63`) và tập `scores = new Set<string>()` (dòng `54`). Thuộc tính `isReady` kiểm tra `this.goals.every(g => this.scores.has(g))` (dòng `153-155`); khi phương thức `score(goal)` hoàn thành mảnh ghép cuối cùng, `this.$course.nextStep()` tự động mở khóa bước kế tiếp (dòng `162-179`).
- **`_refs/mathigon/studio/frontend/components/blank/blank.ts` & `blank-mc.ts`**: Ô điền khuyết thông minh hỗ trợ phân số (`3/4`), sai số cho phép (`180 ± 2`, dòng `51-55, 141-144`), xóa thuộc tính `solution` khỏi DOM ngay khi mount (`this.removeAttr('solution')`, dòng `61` – ghi chú `"Stop students spying!"`) và hệ thống gợi ý leo thang theo số lần thử sai (`this.attempts`, dòng `92-98`).
- **`_refs/mathigon/euclid.js/src/intersection.ts` & `polygon.ts` & `angle.ts`**: Các hàm hình học giải tích phẳng gọn sạch: giao của hai đường thẳng / đường thẳng – đường tròn / hai đường tròn (`intersection.ts#L38-L102`), diện tích có hướng của đa giác bằng công thức Shoelace (`polygon.ts#L37-L51`), bao lồi Monotone Chain (`polygon.ts#L121-L148`).
- **`_refs/mathigon/fermat.js/src/statistics.ts` & `random.ts`**: Thống kê mẫu (`mean`, `median` qua `quantile` 3 phương pháp, `mode`, `variance`, `stdDev` tại `statistics.ts#L12-L79`) và các phân phối xác suất (`bernoulli`, `binomial`, `normal` tại `random.ts#L68-L101`).

---

## 3. Các kỹ thuật đáng học

### Kỹ thuật 1: Máy trạng thái "Cổng mục tiêu" (`Goal-based Step Gate`)

- **Vấn đề**: Trong thí nghiệm khoa học 4 bước của MathLab VN (**Dự đoán → Thử nghiệm → Quan sát → Kết luận**), cổng giữa bước 1 sang bước 2 là "đã chọn/nhập dự đoán", nhưng cổng từ bước 2 (**Thử nghiệm**) sang bước 3 (**Quan sát**) đòi hỏi học sinh **thực sự thao tác trên mô hình** (ví dụ: đã kéo thanh trượt $a$ sang cả miền âm lẫn miền dương, hoặc đã tung xúc xắc ít nhất 100 lần) chứ không chỉ bấm nút "Tiếp theo" cho qua chuyện!
- **Cách Mathigon giải quyết** (`studio/frontend/components/step/step.ts#L53-L179`):
  Đồng nhất mọi yêu cầu (trả lời câu hỏi trắc nghiệm, điền số, kéo hình, bấm nút chạy mô phỏng) thành các mã mục tiêu nguyên tử `goalId: string`. Mỗi thành phần con khi hoàn thành nhiệm vụ chỉ cần phát sự kiện `step.score(goalId)`. Bước hiện tại mở cổng khi và chỉ khi mọi `goalId` bắt buộc đều nằm trong tập `completedGoals`.
- **Pseudo-code TỰ VIẾT**:
  ```text
  KIỂU PhaseName = "PREDICT" | "EXPERIMENT" | "OBSERVE" | "CONCLUDE"

  LỚP ExperimentGateEngine:
    cacPha = ["PREDICT", "EXPERIMENT", "OBSERVE", "CONCLUDE"]
    chiSoHienTai = 0
    mucTieuCanDat: Map<PhaseName, List<GateCondition>>
    mucTieuDaDat: Map<PhaseName, Set<string>>

    HÀM danhGiaThaoTac(modelState, cauTraLoiHienTai):
      pha = cacPha[chiSoHienTai]
      VỚI MỖI dk TRONG mucTieuCanDat.get(pha):
        NẾU dk.kiemTra(modelState, cauTraLoiHienTai) == ĐÚNG:
          mucTieuDaDat.get(pha).add(dk.id)

    HÀM coTheQuaBuocTiep() -> boolean:
      pha = cacPha[chiSoHienTai]
      tatCa = mucTieuCanDat.get(pha)
      daDat = mucTieuDaDat.get(pha)
      // Lưu ý sư phạm: Ở bước PREDICT, chỉ cần học sinh ĐÃ ĐƯA RA DỰ ĐOÁN
      // (dù đúng hay sai đều cho qua cổng để bước sau tự kiểm chứng!)
      TRẢ_VỀ mọi dk trong tatCa đều thuộc daDat
  ```
- **Cách áp dụng vào MathLab VN**:
  Áp dụng trực tiếp vào `ExperimentRunner` (GĐ1) với cải tiến sư phạm quan trọng cho KHKT:
  - Cổng **Dự đoán → Thử nghiệm**: Mở ngay khi học sinh gửi câu dự đoán (không báo đúng/sai ngay để giữ sự tò mò khoa học, đồng thời ghi lại dự đoán ban đầu phục vụ thống kê `analytics` cho giáo viên!).
  - Cổng **Thử nghiệm → Quan sát**: Mở khi học sinh đạt đủ điều kiện tương tác tối thiểu trên `EngineAdapter` (ví dụ: thay đổi tham số ít nhất $k$ lần hoặc đạt trạng thái mục tiêu).
  - Cổng **Quan sát → Kết luận**: Kiểm tra câu trả lời đọc số liệu có gợi ý tăng dần.

---

### Kỹ thuật 2: Chấm đáp án linh hoạt (Phân số, Dung sai `±`, Chống xem trộm DOM & Gợi ý theo tầng)

- **Vấn đề**: Học sinh THCS Việt Nam khi đo góc hoặc diện tích trên hình động có thể đọc được $59{,}8^\circ$ thay vì $60^\circ$, hoặc nhập phân số `1/2` hoặc số thập phân `0,5` (dùng dấu phẩy theo chuẩn Việt Nam!). Nếu so khớp chuỗi cứng `"0.5"` sẽ chấm sai oan cho học sinh. Ngoài ra, nếu lưu đáp án trong attribute HTML hoặc lộ liễu khi làm bài kiểm tra lớp học sẽ dễ bị học sinh khá tin học mở DevTools xem trước.
- **Cách Mathigon giải quyết** (`studio/frontend/components/blank/blank.ts#L13-L20, L51-L62, L92-L98, L135-L150`):
  - Chuẩn hóa đầu vào: nhận diện dạng phân số `p/q`, đổi thành số thực và so sánh bằng `nearlyEquals` hoặc biên dung sai `|input - target| <= tolerance`.
  - Theo dõi số lần thử sai `attempts`: sai lần 1 chỉ báo thử lại, sai lần 2 hiện `hint` gợi ý phương pháp, sai quá nhiều lần mới mở hướng dẫn chi tiết.
- **Pseudo-code TỰ VIẾT**:
  ```text
  HÀM docSoHocSinhVietNam(chuoiNhap):
    sach = chuoiNhap.trim().thayThe(",", ".") // Hỗ trợ cả 0,5 và 0.5!
    NẾU khopMauPhanSo(sach, "^-?[0-9]+/[1-9][0-9]*$"):
      [tu, mau] = sach.tach("/")
      TRẢ_VỀ soThuc(tu) / soThuc(mau)
    TRẢ_VỀ soThuc(sach)

  HÀM chamDapAnSo(chuoiNhap, dapAnChuan, saiSoChoPhep = 1e-3):
    giaTri = docSoHocSinhVietNam(chuoiNhap)
    NẾU laNaN(giaTri): TRẢ_VỀ SAI
    TRẢ_VỀ triTuyetDoi(giaTri - dapAnChuan) <= saiSoChoPhep
  ```
- **Cách áp dụng vào MathLab VN**:
  1. Chuẩn hóa bộ chấm đáp án tiếng Việt hỗ trợ cả dấu phẩy thập phân `,` và dấu chấm `.`, phân số `a/b`, và ngưỡng dung sai `tolerance` trong `ExperimentSpec`.
  2. Ở chế độ **Tự luyện**, chấm ngay tại trình duyệt kèm gợi ý 3 cấp độ; ở chế độ **Bài giao lấy điểm (Assignment)**, Backend Spring Boot có thể ẩn trường `correctAnswer` khi trả đề cho học sinh và chấm chính xác phía server khi nộp `Submission` (GĐ4)!

---

### Kỹ thuật 3: Công thức Hình học Giải tích & Thống kê tinh gọn (với hiệu chỉnh chuẩn SGK Việt Nam)

- **Vấn đề**: Cần tính diện tích đa giác lồi/lõm bất kỳ khi kéo đỉnh (GĐ3) và tính trung bình cộng, trung vị, mốt (GĐ5) nhanh, chính xác, không phụ thuộc thư viện nặng.
- **Cách Mathigon giải quyết & Điểm cần tinh chỉnh cho SGK Việt Nam**:
  - Trong `euclid.js/src/polygon.ts#L37-L51`, diện tích đa giác $n$ đỉnh tính bằng công thức Shoelace chỉ tốn $O(n)$ phép nhân cộng.
  - Trong `fermat.js/src/statistics.ts#L45-L64`, hàm `mode(values)` trả về `undefined` nếu có **2 giá trị cùng đạt tần số lớn nhất**! Tuy nhiên, theo **SGK Toán 7 & Toán 9 chương trình GDPT 2018 Việt Nam**, một mẫu số liệu **có thể có nhiều mốt** (trả về danh sách các giá trị có tần số lớn nhất)!
  - Tương tự, `fermat.js/src/random.ts` dùng trực tiếp `Math.random()` không có `seed`, nên MathLab VN sẽ kết hợp cấu trúc phân phối của `fermat.js` với `SeededRandom` học từ PhET `dot`.
- **Pseudo-code TỰ VIẾT** (chuẩn hóa theo SGK Toán GDPT 2018):
  ```text
  HÀM tinhCacMotSGK(daySo[]): // Trả về mảng các mốt theo chuẩn SGK Toán VN
    NẾU daySo rỗng: TRẢ_VỀ []
    bangTanSo = Map<number, number>()
    tanSoMax = 0
    VỚI MỖI x TRONG daySo:
      f = (bangTanSo.get(x) ?? 0) + 1
      bangTanSo.set(x, f)
      NẾU f > tanSoMax: tanSoMax = f

    TRẢ_VỀ tatCaKhoa(bangTanSo) LỌC_THEO (x => bangTanSo.get(x) == tanSoMax)

  HÀM dienTichDaGiacShoelace(dinh[]):
    n = dinh.length
    NẾU n < 3: TRẢ_VỀ 0
    tong = 0
    CHO i TỪ 0 ĐẾN n - 1:
      j = (i + 1) % n
      tong += dinh[i].x * dinh[j].y - dinh[j].x * dinh[i].y
    TRẢ_VỀ triTuyetDoi(tong) / 2
  ```
- **Cách áp dụng vào MathLab VN**:
  Dùng công thức Shoelace cho phép đo diện tích đa giác ở `Geometry2DAdapter` (GĐ3) và cài đặt bộ hàm thống kê bám sát định nghĩa SGK Việt Nam (nhiều mốt, trung vị chẵn/lẻ tường minh, bảng tần số) ở `StatisticsAdapter` (GĐ5).

---

## 4. Hạn chế đối với học sinh THCS Việt Nam

1. **Giấy phép nội dung đóng (`All rights reserved`)**: Toàn bộ bài học trong `mathigon/textbooks` giữ bản quyền thương mại, không được phép dịch tự do hay chỉnh sửa để phát hành riêng.
2. **Tạo bài mới đòi hỏi biết lập trình TypeScript + Pug/Markdown + SCSS**: Giáo viên phổ thông Việt Nam không thể tự kéo-thả tạo bài thí nghiệm trên Mathigon Textbooks (khác với `ExperimentBuilder` không cần code của MathLab VN).
3. **Bản địa hóa tiếng Việt chưa hoàn thiện và lệch chuẩn thuật ngữ/công thức**: Ví dụ cách tính tứ phân vị/mốt trong `fermat.js` khác định nghĩa SGK Toán 7–9 GDPT 2018; cách viết dấu thập phân mặc định là dấu chấm.

---

## 5. Kỹ thuật đã áp dụng
- **GĐ3 – Diện tích đa giác bằng công thức Shoelace:** [`measure.ts`](../../frontend/src/core/geometry/measure.ts).
- **GĐ4 – Chấm đáp án số có dung sai, thực hiện ở máy chủ:** [`AutoGrader.java`](../../backend/src/main/java/vn/mathlab/submission/AutoGrader.java). Khác Mathigon ở chỗ đáp án không được gửi tới trình duyệt khi làm bài được giao.
- **GĐ5 – Số đặc trưng của mẫu số liệu:** [`statistics.ts`](../../frontend/src/core/statistics/statistics.ts). Khác Mathigon ở chỗ trả về mọi mốt khi có nhiều giá trị cùng tần số lớn nhất.
