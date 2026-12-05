# THIRD_PARTY – Minh bạch Thư viện, Nguồn tham khảo & Phần tự phát triển

Tài liệu này ghi nhận đầy đủ giấy phép phần mềm của các thư viện tích hợp trực tiếp, các kho mã nguồn mở dùng để nghiên cứu thuật toán/kiến trúc (lưu cục bộ tại `_refs/`, không đưa vào mã nguồn phân phối), và ranh giới **phần tự phát triển 100%** của dự án **MathLab VN** nhằm đảm bảo tính liêm chính khoa học khi dự thi KHKT.

---

## 1. Thư viện cài đặt trực tiếp

Chỉ sử dụng các thư viện có giấy phép nguồn mở tương thích thương mại và giáo dục (**MIT**, **Apache-2.0**, **BSD**); phông chữ dùng **OFL-1.1**.

Cột **GĐ** cho biết thư viện đã được cài đặt thật (ghi rõ giai đoạn) hay còn là dự kiến.

### 1.1. Frontend (`npm`)

| Thư viện | Vai trò trong MathLab VN | Giấy phép | GĐ |
|---|---|---|---|
| `react`, `react-dom` | Khung giao diện người dùng | MIT | **GĐ1 ✔** |
| `typescript`, `vite`, `vitest` | Kiểm tra kiểu tĩnh, đóng gói và chạy unit test | Apache-2.0 / MIT | **GĐ1 ✔** |
| `tailwindcss` (v4, qua `@tailwindcss/vite`) | Hệ thống thiết kế giao diện đáp ứng (Desktop/Mobile) | MIT | **GĐ1 ✔** |
| `zod` (v4) | Định nghĩa schema `ExperimentSpec` và sinh hợp đồng `/contracts` | MIT | **GĐ1 ✔** |
| `@testing-library/react`, `jsdom` | Kiểm thử giao diện theo hành vi người dùng | MIT | **GĐ1 ✔** |
| `tsx`, `oxlint` | Chạy script TypeScript và kiểm tra tĩnh mã nguồn | MIT | **GĐ1 ✔** |
| `mathjs` (nhập qua entry `mathjs/number`) | Phân tích cú pháp & biên dịch biểu thức toán học an toàn (thay thế `eval`) | Apache-2.0 | **GĐ2 ✔** |
| `jsxgraph` | Lớp hiển thị SVG/Canvas 2D cho đồ thị và đối tượng hình học phẳng | Dual: **MIT** OR LGPL-3.0 (chọn nhánh **MIT**) | **GĐ2 ✔** |
| `react-router-dom` | Điều hướng SPA nhiều màn hình | MIT | Chưa cần |
| `katex` | Hiển thị ký hiệu, công thức toán học chất lượng in ấn | MIT | GĐ2 |
| `three` | Chỉ vẽ hình 3D bằng WebGL; phép trải hình do dự án tự tính | MIT | **GĐ4 ✔** |
| `@fontsource-variable/baloo-2`, `@fontsource-variable/lexend` | Phông chữ tiêu đề và nội dung, có đủ dấu tiếng Việt | OFL-1.1 | **GĐ4 ✔** |
| `@stomp/stompjs` | Kết nối WebSocket STOMP cho chế độ trình chiếu đồng bộ (nhập động, không nằm trong gói tải trang đầu) | Apache-2.0 | **GĐ6 ✔** |
| `openapi-typescript`, `openapi-fetch` | Sinh client TypeScript tự động từ đặc tả OpenAPI của Backend | MIT | GĐ2 |

> **Đã loại khỏi kế hoạch**: `@react-three/fiber`, `@react-three/drei` — `Solid3DAdapter` gọi thẳng `three` nên không cần lớp bọc React.
>
> **Đã loại khỏi kế hoạch**: `recharts` — biểu đồ tự vẽ bằng SVG (`frontend/src/features/stage/charts.ts`) để điều khiển được trục đứng và giải thích được từng phép tính.
>
> **Đã loại khỏi kế hoạch**: `zod-to-json-schema` — Zod 4 tích hợp sẵn `z.toJSONSchema()` nên gói này không còn cần thiết (xem ADR-0001 mục 4).

### 1.2. Backend (`Maven`)

| Thư viện | Vai trò trong MathLab VN | Giấy phép | GĐ |
|---|---|---|---|
| `spring-boot-starter-*` (WebMvc, Data JPA, Data Redis, Validation, Flyway, Actuator) — Spring Boot **4.2** / Java 21 | Khung ứng dụng Backend cốt lõi | Apache-2.0 | **GĐ1 ✔** |
| `spring-modulith-starter-core`, `spring-modulith-starter-test`, `spring-modulith-actuator` (v2.2) | Kiểm tra ranh giới kiến trúc Modular Monolith và sinh sơ đồ C4 từ mã nguồn | Apache-2.0 | **GĐ1 ✔** |
| `org.postgresql:postgresql` + `org.flywaydb:flyway-database-postgresql` | Trình điều khiển PostgreSQL 16 và quản lý phiên bản lược đồ DB | BSD-2-Clause / Apache-2.0 | **GĐ1 ✔** |
| `com.networknt:json-schema-validator` (v3, chạy trên Jackson 3) | Xác thực `ExperimentSpec` JSONB đối chiếu với `/contracts` | Apache-2.0 | **GĐ1 ✔** |
| `org.springdoc:springdoc-openapi-starter-webmvc-ui` (v3) | Sinh đặc tả OpenAPI 3.1 và giao diện tài liệu Swagger UI | Apache-2.0 | **GĐ1 ✔** |
| `junit-jupiter`, `mockito`, `assertj`, `archunit` | Kiểm thử đơn vị, kiểm thử lát cắt và kiểm thử ranh giới kiến trúc | EPL-2.0 / MIT / Apache-2.0 | **GĐ1 ✔** |
| `spring-boot-starter-security`, `spring-boot-starter-oauth2-resource-server` | Chuỗi filter bảo mật, ký/xác thực JWT bằng Nimbus (không dùng `jjwt` nữa — xem ADR-0004 mục 4.2) | Apache-2.0 | **GĐ2 ✔** |
| `spring-security-test` | Kiểm thử phân quyền theo vai trò ở tầng web | Apache-2.0 | **GĐ2 ✔** |
| `org.mapstruct:mapstruct` | Ánh xạ biên dịch tĩnh giữa JPA Entity và Java `record` DTO | Apache-2.0 | Chưa cần |
| `spring-boot-starter-websocket` | Trình chiếu đồng bộ qua STOMP | Apache-2.0 | **GĐ6 ✔** |
| `testcontainers-postgresql`, `spring-boot-testcontainers` | Kiểm thử tích hợp với PostgreSQL và Redis thật | MIT / Apache-2.0 | **GĐ3 ✔** |

### 1.3. Ảnh Docker

| Ảnh | Vai trò | Giấy phép |
|---|---|---|
| `postgres:16-alpine` | Cơ sở dữ liệu quan hệ + JSONB | PostgreSQL License |
| `redis:7-alpine` | Cache-aside và rate limiting | BSD-3-Clause (Redis 7.x) |
| `eclipse-temurin:21-jre-alpine`, `maven:3.9-eclipse-temurin-21` | Chạy và build Backend | GPL-2.0-with-classpath-exception (OpenJDK) / Apache-2.0 |
| `node:24-alpine`, `nginx:1.27-alpine` | Build và phục vụ Frontend tĩnh | MIT / BSD-2-Clause |
| `caddy:2-alpine` | Cổng vào khi chạy thật, tự xin chứng chỉ HTTPS | Apache-2.0 |

---

## 2. Kho mã nguồn tham khảo học thuật (`_refs/` – CHỈ ĐỌC, KHÔNG SAO CHÉP)

Các kho dưới đây được clone vào thư mục cục bộ `_refs/` (đã loại trừ trong `.gitignore`) ở GĐ0 để đọc hiểu kiến trúc và thuật toán. **MathLab VN tuyệt đối không sao chép mã nguồn, nội dung bài học, câu chữ hay tài nguyên hình ảnh** từ các kho này:

| Kho tham khảo | Giấy phép gốc | Nội dung nghiên cứu & học hỏi | Tài liệu phân tích |
|---|---|---|---|
| `github.com/jsxgraph/jsxgraph` | `MIT OR LGPL-3.0` | Cách tổ chức `parents`/`childElements`, gom lô `suspendUpdate`, chia đôi thích ứng đường cong và ngắt nét tiệm cận | [`docs/research/jsxgraph.md`](docs/research/jsxgraph.md) |
| `github.com/stevenpetryk/mafs` | `MIT` | Hàm chiếu ràng buộc điểm kéo `constrain(pos)`, bảo toàn tỉ lệ đẳng cự `1:1`, lấy mẫu lệch tâm chống răng cưa | [`docs/research/mafs.md`](docs/research/mafs.md) |
| `github.com/phetsims/{axon, dot, scenery, example-sim, area-model-algebra}` | `MIT` (thư viện lõi) / `GPL-3.0` (mô phỏng) | Mẫu `Property<T>` có `initialValue` & `reset()`, tách nghiêm ngặt `Model–View`, PRNG có seed, mô hình diện tích chia vách | [`docs/research/phetsims.md`](docs/research/phetsims.md) |
| `github.com/mathigon/{studio, euclid.js, fermat.js, textbooks}` | `MIT` (thư viện) / `All rights reserved` (nội dung `textbooks`) | Cơ chế cổng mục tiêu (`goals` / `scores`), chấm đáp án có dung sai `±` & gợi ý leo thang, công thức Shoelace | [`docs/research/mathigon.md`](docs/research/mathigon.md) |
| `github.com/geogebra/geogebra` | `EUPL 1.2` / Phi thương mại | Khái niệm tách Đối tượng (`Geo`) – Phép dựng (`Algo`), lịch sử từng bước dựng hình (`Construction`), đồng bộ Đại số ↔ Hình học, tập cập nhật không trùng lặp | [`docs/research/geogebra.md`](docs/research/geogebra.md) |

---

## 3. Phần tự phát triển của MathLab VN (Original Contributions)

Toàn bộ các thành phần sau đây do nhóm phát triển **tự thiết kế và viết mã mới hoàn toàn (clean-room implementation)**:

1. **Đặc tả dữ liệu `ExperimentSpec` & Hợp đồng đa ngôn ngữ (`/contracts`)**: Ngôn ngữ khai báo JSON thống nhất cho 6 bộ mô phỏng toán THCS kèm quy trình 4 bước và khóa đối tượng.
2. **Lõi trạng thái phản ứng `core/property` & Khung `ExperimentRunner` 4 bước POE có cổng**: Máy trạng thái sư phạm *Dự đoán → Thử nghiệm → Quan sát → Kết luận* kết hợp bộ đọc số chuẩn Việt Nam (dấu phẩy thập phân `,`, phân số, dung sai).
3. **Đồ thị phụ thuộc hình học `DependencyGraph` & Bộ giải ràng buộc**: Thuật toán kiểm tra chu trình, thu thập nhánh con bị ảnh hưởng và sắp xếp tô-pô Kahn xử lý đồ thị hình thoi không tính lặp. Mã nguồn: `frontend/src/core/geometry` (**GĐ3 ✔**). Trình phát lại từng bước dựng hình kèm lời kể nằm ở `frontend/src/core/geometry/playback.ts` (**GĐ7 ✔**).
4. **Hệ thống 6 `EngineAdapter` & Cây bản lề trải hình 3D (`HingeTree`)**: Bao gồm hoạt ảnh trải phẳng liên tục các khối đa diện/tròn xoay bám sát SGK Toán 6–9 GDPT 2018 và bộ sinh giả ngẫu nhiên `Mulberry32` có hạt giống. Cây bản lề nằm ở `frontend/src/core/solid` (**GĐ4 ✔**); phép thử ngẫu nhiên, thống kê và cân phương trình nằm ở `frontend/src/core/{probability,statistics,algebra}` (**GĐ5 ✔**).
5. **Trình tạo bài kéo-thả không cần code (`ExperimentBuilder`)**: Giao diện dành cho giáo viên và học sinh Việt Nam tự biên soạn, khóa đối tượng và cải biên (`Fork`) bài thí nghiệm.
6. **Toàn bộ Hệ thống Backend Modular Monolith (Java 21 + Spring Boot 4)**: Xác thực JWT rotation, lưu trữ phiên bản bất biến `ExperimentVersion` (JSONB), giao bài – chấm điểm tự động, thống kê nhận thức sai lầm (`Analytics`) và đồng bộ tham số trình chiếu qua WebSocket STOMP.
7. **Nhật ký thử nghiệm và dấu hiệu tư duy** (**GĐ5 ✔**): Ghi lại, so sánh các lần thử; gợi ý cho giáo viên nên hỏi thêm em nào, không tự chấm điểm tư duy.
8. **Bộ học liệu mẫu Tiếng Việt (23 bài thí nghiệm, GĐ7 ✔)**: Tự biên soạn mới 100% bám sát yêu cầu cần đạt của Chương trình GDPT 2018 (lớp 6–9), không dịch hay trích dẫn bài từ Mathigon/GeoGebra.
