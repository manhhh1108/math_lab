# MathLab VN – Phòng thí nghiệm Toán học Trực tuyến cho Học sinh THCS

> Dự án nghiên cứu Khoa học Kỹ thuật (KHKT) – Hỗ trợ học tập khám phá môn Toán lớp 6–9 theo Chương trình Giáo dục Phổ thông 2018.

## 1. Giới thiệu

**MathLab VN** giúp học sinh THCS chuyển từ *"đọc công thức có sẵn"* sang trực tiếp **"làm thí nghiệm toán học"** theo quy trình nhận thức khoa học **4 bước có cổng kiểm soát**:

```text
[1. DỰ ĐOÁN] ──(cổng)──▶ [2. THỬ NGHIỆM] ──(cổng)──▶ [3. QUAN SÁT] ──(cổng)──▶ [4. KẾT LUẬN]
```

### 7 nhóm chức năng chính
1. **Đồ thị hàm số (`graph2d`)**: Nhập biểu thức an toàn, thanh trượt tham số thời gian thực, đa đồ thị, tìm giao điểm, chế độ để lại vết (`trace`).
2. **Hình học phẳng động (`geometry2d`)**: Dựng điểm, đoạn, đường thẳng, đường tròn, đa giác, trung điểm, vuông góc, song song, phân giác; đo độ dài/góc/diện tích; kéo thả bảo toàn ràng buộc; phát lại từng bước dựng hình.
3. **Hình học không gian (`solid3d`)**: 7 khối chuẩn Toán 6–9 (hộp chữ nhật, lập phương, lăng trụ đứng, chóp đều, trụ, nón, cầu), tính diện tích/thể tích và **hoạt ảnh trải hình phẳng (net)**.
4. **Mô phỏng thực nghiệm (`statistics` & `probability` & đại số)**: Hằng đẳng thức diện tích, cân phương trình, ghép hình Pythagore, tung xu/xúc xắc 1–10.000 lần (PRNG có seed), biểu đồ và số đặc trưng thống kê chuẩn SGK Việt Nam.
5. **Trình tạo bài không cần code (`ExperimentBuilder`)**: Giáo viên/học sinh dựng hình, khóa/mở đối tượng, soạn câu hỏi 4 bước, quản lý lịch sử phiên bản, khôi phục và `Fork`.
6. **Lớp học trực tuyến**: Vào lớp bằng mã `joinCode` hoặc dùng tài khoản do giáo viên tạo (không cần email), giao bài, nộp bài, chấm tự động và phân tích thống kê sai lầm dự đoán của cả lớp.
7. **Chế độ trình chiếu đồng bộ (`WebSocket`)**: Giáo viên kéo thanh trượt trên máy giảng viên, màn hình học sinh đồng bộ tức thì.

---

## 2. Cấu trúc Monorepo

```text
MathLab/
├── frontend/                 # React 19 + TypeScript + Vite + TailwindCSS v4
│   ├── src/contracts/        # Nguồn sự thật của ExperimentSpec (Zod 4)
│   ├── src/core/             # Lõi không phụ thuộc React: state, random, grading, runner
│   └── src/features/         # Giao diện theo tính năng
├── backend/                  # Java 21 + Spring Boot 4 + PostgreSQL 16 + Redis
│   └── src/main/java/vn/mathlab/{auth,user,classroom,experiment,
│       assignment,submission,analytics,realtime,common}/   # 9 module nghiệp vụ
├── contracts/                # JSON Schema + bài mẫu, sinh tự động từ Zod, dùng chung FE & BE
├── docs/
│   ├── research/             # Nghiên cứu mã nguồn các nền tảng toán học mở (GĐ0)
│   ├── adr/                  # Architecture Decision Records (GĐ0+)
│   ├── khkt/                 # Hỏi đáp bảo vệ KHKT & hướng dẫn thực nghiệm sư phạm
│   └── interview/            # Tài liệu ôn phỏng vấn Java Backend gắn với code thực tế
├── _refs/                    # Kho mã nguồn tham khảo chỉ đọc (đã thêm vào .gitignore)
├── docker-compose.yml        # PostgreSQL 16 + Redis 7 (+ profile `full` cho cả FE/BE)
├── THIRD_PARTY.md            # Danh mục thư viện, nguồn tham khảo, giấy phép & phần tự phát triển
└── README.md
```

> **Quy tắc quan trọng**: `contracts/` **không sửa tay**. Nó được sinh ra từ `frontend/src/contracts/*.ts` bằng `npm run contracts:build`, rồi Maven chép vào classpath của Backend lúc đóng gói.

---

## 3. Lộ trình phát triển theo giai đoạn

- [x] **GĐ0 – Nghiên cứu công nghệ & Kiến trúc** *(Hoàn thành)*
- [x] **GĐ1 – Nền tảng**: Khung dự án FE/BE, lõi `Property`, `ExperimentSpec` + `/contracts`, `ExperimentRunner` 4 bước, Docker Compose, Flyway V1, `ProblemDetail`, OpenAPI.
- [x] **GĐ2 – Đồ thị hàm số + Xác thực**: `Graph2DAdapter` + 3 bài mẫu; JWT Access/Refresh, Security Filter Chain, `@PreAuthorize`.
- [x] **GĐ3 – Hình học phẳng + Quản lý bài**: Đồ thị phụ thuộc DAG tự viết + `Geometry2DAdapter`; Experiment CRUD, JSONB, Schema Validator, Phiên bản, Fork, ShareLink, `@Version`.
- [x] **GĐ4 – Hình không gian + Lớp học**: `Solid3DAdapter` + trải hình 3D; Classroom, Enrollment, Assignment, Submission chấm tự động `@Transactional`.
- [x] **GĐ5 – Thống kê, Xác suất, Đại số + Phân tích**: `StatisticsAdapter`, `ProbabilityAdapter` (PRNG có seed), `AlgebraAdapter`; nhật ký thử nghiệm; Analytics, Redis Cache-aside, tối ưu N+1 & Index.
- [x] **GĐ6 – Trình tạo bài + Trình chiếu**: `ExperimentBuilder`, chế độ trình chiếu realtime; WebSocket STOMP, Rate limit, Testcontainers, CI.
- [x] **GĐ7 – Hoàn thiện & Thực nghiệm sư phạm**: 23 bài mẫu Toán 6–9, phát lại cách dựng hình, tối ưu di động, hướng dẫn triển khai và bộ hồ sơ KHKT; chấm đáp án số gõ kèm đơn vị, tự lưu bài đang làm, khoá dự đoán ở bài được giao, nhắc lại dự đoán ở bước Quan sát, xuất bảng kết quả lớp ra Excel (có tuỳ chọn ẩn tên); giáo viên tạo tài khoản không cần email cho cả lớp, in phiếu đăng nhập và cấp lại mật khẩu; màn kết quả ghi dự đoán bằng giọng trung tính và hiện đáp án đúng. *Số liệu thực nghiệm sư phạm chưa có: nhóm cần thu trên lớp học thật.*

---

## 4. Chạy dự án

### 4.1. Yêu cầu môi trường

| Công cụ | Phiên bản | Ghi chú |
|---|---|---|
| Node.js | ≥ 22 | Chạy `/frontend` và sinh `/contracts` |
| JDK | 21 (LTS) | Bắt buộc đúng 21 — backend dùng Virtual Threads |
| Docker | ≥ 24 | Chạy PostgreSQL 16 và Redis 7 |

### 4.2. Khởi động nhanh (cách khuyên dùng khi phát triển)

```bash
# 1. Hạ tầng: PostgreSQL 16 + Redis 7
docker compose up -d db redis

# 2. Backend — tự chạy Flyway tạo lược đồ ở lần khởi động đầu
cd backend && ./mvnw spring-boot:run        # Windows: .\mvnw.cmd spring-boot:run

# 3. Frontend (cửa sổ terminal khác)
cd frontend && npm install && npm run dev
```

| Địa chỉ | Nội dung |
|---|---|
| <http://localhost:5173> | Giao diện: bài mẫu, thư viện chung, bài của tôi, lớp học, soạn bài |
| <http://localhost:5173/trinh-chieu/MÃ> | Học sinh vào xem giáo viên trình chiếu |
| <http://localhost:8080/api/docs> | Swagger UI |
| <http://localhost:8080/api/openapi.json> | Đặc tả OpenAPI để sinh client TypeScript |
| <http://localhost:8080/actuator/modulith> | Cấu trúc 9 module nghiệp vụ đọc từ mã nguồn thật |

Đăng ký tài khoản **giáo viên** cần mã, mặc định là `giao-vien`. Khi triển khai thật, hãy đổi mã bằng biến môi trường `MATHLAB_TEACHER_CODE`; để trống thì không ai tự đăng ký làm giáo viên được.

Redis chỉ giúp mở bài nhanh hơn. Nếu Redis ngừng, web vẫn chạy nhưng mỗi lần mở bài chậm thêm khoảng 0,3 giây.

Chạy thật trên một máy chủ, có HTTPS và sao lưu: xem [`docs/trien-khai.md`](docs/trien-khai.md).

Bản dùng thử 23 bài mẫu không cần tài khoản (chỉ giao diện, không cần máy chủ): `npm run build:dung-thu` trong `frontend`, đưa lên Cloudflare Pages theo [`docs/dua-len-mang.md`](docs/dua-len-mang.md). Bản đầy đủ cũng có lối vào này ở `/dung-thu`.

Trình diễn ở hội thi trên một laptop Windows, không cần Internet: bấm đúp `deploy\demo\chay.cmd`, chi tiết ở [`docs/trinh-dien-offline.md`](docs/trinh-dien-offline.md).

Chạy trọn gói trong Docker (không cần cài Node/JDK trên máy):

```bash
docker compose --profile full up --build
```

### 4.3. Build & kiểm thử

```bash
# Frontend
cd frontend
npm test              # Vitest
npm run typecheck     # TypeScript strict
npm run lint
npm run build

# Hợp đồng dữ liệu — CHẠY LẠI MỖI KHI SỬA src/contracts/*.ts
npm run contracts:build    # sinh /contracts từ Zod
npm run contracts:check    # CI: thoát mã 1 nếu /contracts lệch với Zod

# Backend
cd backend
./mvnw test           # gồm ModularityTests kiểm tra ranh giới module bằng ArchUnit
./mvnw verify         # thêm test tích hợp *IT với PostgreSQL và Redis thật, cần bật Docker
```

`./mvnw test` **không cần** cơ sở dữ liệu. `./mvnw verify` tự tạo PostgreSQL và Redis tạm bằng Testcontainers, không đụng tới dữ liệu trong `docker compose`.

### 4.4. Thử nhanh vòng khép kín của hợp đồng dữ liệu

```bash
curl -X POST http://localhost:8080/api/experiments/validate \
     -H "Content-Type: application/json" \
     --data-binary @contracts/examples/linear-function-spec.json
```

Spec sai cấu trúc sẽ nhận lỗi RFC 7807 kèm danh sách `errors` tiếng Việt theo từng trường.

---

## 5. Tài liệu nghiên cứu & kiến trúc

- Tổng hợp so sánh & khoảng trống nghiên cứu: [`docs/research/00-tong-hop.md`](docs/research/00-tong-hop.md)
- Phân tích từng nền tảng: [`jsxgraph.md`](docs/research/jsxgraph.md), [`mafs.md`](docs/research/mafs.md), [`phetsims.md`](docs/research/phetsims.md), [`mathigon.md`](docs/research/mathigon.md), [`geogebra.md`](docs/research/geogebra.md)
- Quyết định kiến trúc (ADR): [`docs/adr/`](docs/adr/) — ADR-0001 và ADR-0003 có phần **bổ sung ghi lại các quyết định phát sinh khi triển khai GĐ1**
- Câu hỏi hội đồng giám khảo KHKT: [GĐ0](docs/khkt/gd0-nghien-cuu.md), [GĐ3](docs/khkt/gd3-hinh-hoc-phang.md), [GĐ4](docs/khkt/gd4-hinh-khong-gian-lop-hoc.md), [GĐ1](docs/khkt/gd1-nen-tang.md), [GĐ2](docs/khkt/gd2-do-thi-dang-nhap.md), [GĐ5](docs/khkt/gd5-thong-ke-xac-suat-dai-so.md), [GĐ6](docs/khkt/gd6-trinh-tao-bai-trinh-chieu.md), [GĐ7](docs/khkt/gd7-hoan-thien.md)
- Hồ sơ dự thi: [dàn ý báo cáo](docs/khkt/ho-so/bao-cao-dan-y.md), [poster](docs/khkt/ho-so/poster.md), [kịch bản trình diễn](docs/khkt/ho-so/kich-ban-trinh-dien.md), [kế hoạch thực nghiệm](docs/khkt/ho-so/thuc-nghiem-su-pham.md)
- Đưa lên máy chủ thật: [`docs/trien-khai.md`](docs/trien-khai.md)
- Trình diễn không cần mạng: [`docs/trinh-dien-offline.md`](docs/trinh-dien-offline.md)
- Đưa bản dùng thử lên Internet: [`docs/dua-len-mang.md`](docs/dua-len-mang.md)
- Ôn phỏng vấn Backend: [GĐ0](docs/interview/gd0-kien-truc.md), [GĐ3](docs/interview/gd3-quan-ly-bai.md), [GĐ4](docs/interview/gd4-lop-hoc-nop-bai.md), [GĐ1](docs/interview/gd1-nen-tang.md), [GĐ2](docs/interview/gd2-xac-thuc-jwt.md), [GĐ5](docs/interview/gd5-thong-ke-cache.md), [GĐ6](docs/interview/gd6-websocket-rate-limit.md), [GĐ7](docs/interview/gd7-trien-khai.md)
