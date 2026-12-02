# THIRD_PARTY – Minh bạch Thư viện, Nguồn tham khảo & Phần tự phát triển

Tài liệu này ghi nhận đầy đủ giấy phép phần mềm của các thư viện tích hợp trực tiếp, các kho mã nguồn mở dùng để nghiên cứu thuật toán/kiến trúc (lưu cục bộ tại `_refs/`, không đưa vào mã nguồn phân phối), và ranh giới **phần tự phát triển 100%** của dự án **MathLab VN** nhằm đảm bảo tính liêm chính khoa học khi dự thi KHKT.

---

## 1. Thư viện cài đặt trực tiếp (Dependencies dự kiến từ GĐ1–GĐ6)

Chỉ sử dụng các thư viện có giấy phép nguồn mở tương thích thương mại và giáo dục (**MIT**, **Apache-2.0**, **BSD**):

### 1.1. Frontend (`npm`)

| Thư viện | Vai trò trong MathLab VN | Giấy phép |
|---|---|---|
| `react`, `react-dom`, `react-router-dom` | Khung giao diện người dùng và điều hướng SPA | MIT |
| `typescript`, `vite`, `vitest` | Ngôn ngữ kiểm tra kiểu tĩnh, công cụ đóng gói và chạy unit test | Apache-2.0 / MIT |
| `tailwindcss` | Hệ thống thiết kế giao diện đáp ứng (Responsive Desktop/Mobile) | MIT |
| `jsxgraph` | Lớp hiển thị SVG/Canvas 2D cho đồ thị và đối tượng hình học phẳng | Dual: **MIT** OR LGPL-3.0 (chọn nhánh **MIT**) |
| `mathjs` | Phân tích cú pháp & biên dịch biểu thức toán học an toàn (thay thế `eval`) | Apache-2.0 |
| `katex` | Hiển thị ký hiệu, công thức toán học chất lượng in ấn | MIT |
| `three`, `@react-three/fiber`, `@react-three/drei` | Đồ họa 3D WebGL cho Hình học không gian và hoạt ảnh trải hình | MIT |
| `recharts` (hoặc `chart.js`) | Biểu đồ cột, quạt tròn, đoạn thẳng và đường hội tụ tần số tương đối | MIT |
| `zod`, `zod-to-json-schema` | Định nghĩa schema `ExperimentSpec` và sinh hợp đồng `/contracts` | MIT / ISC |
| `@stomp/stompjs` | Kết nối WebSocket STOMP cho chế độ trình chiếu đồng bộ | Apache-2.0 |
| `openapi-typescript`, `openapi-fetch` | Sinh client TypeScript tự động từ đặc tả OpenAPI của Backend | MIT |

### 1.2. Backend (`Maven`)

| Thư viện | Vai trò trong MathLab VN | Giấy phép |
|---|---|---|
| `spring-boot-starter-*` (Web, Data JPA, Security, Validation, Cache, WebSocket, Actuator) | Khung ứng dụng Backend cốt lõi (Spring Boot 3.x / Java 21) | Apache-2.0 |
| `spring-modulith-starter-core`, `spring-modulith-starter-test` | Kiểm tra ranh giới kiến trúc Modular Monolith và sự kiện miền | Apache-2.0 |
| `org.postgresql:postgresql` + `org.flywaydb:flyway-core` | Trình điều khiển PostgreSQL 16 và quản lý phiên bản lược đồ DB | BSD-2-Clause / Apache-2.0 |
| `spring-boot-starter-data-redis` | Lưu đệm bài công khai (Cache-aside) và giới hạn tốc độ truy cập | Apache-2.0 |
| `io.jsonwebtoken:jjwt-*` (hoặc `spring-boot-starter-oauth2-resource-server` Nimbus JOSE) | Ký và xác thực JWT Access Token | Apache-2.0 |
| `org.mapstruct:mapstruct` | Ánh xạ biên dịch tĩnh giữa JPA Entity và Java `record` DTO | Apache-2.0 |
| `com.networknt:json-schema-validator` | Xác thực `ExperimentSpec` JSONB đối chiếu với `/contracts` | Apache-2.0 |
| `org.springdoc:springdoc-openapi-starter-webmvc-ui` | Sinh đặc tả OpenAPI 3.1 và giao diện tài liệu Swagger UI | Apache-2.0 |
| `junit-jupiter`, `mockito`, `assertj`, `testcontainers` | Kiểm thử đơn vị, kiểm thử lát cắt và kiểm thử tích hợp với DB thật | EPL-2.0 / MIT / Apache-2.0 |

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

1. **Đặc tả dữ liệu `ExperimentSpec` & Hợp đồng đa ngôn ngữ (`/contracts`)**: Ngôn ngữ khai báo JSON thống nhất cho 5 bộ mô phỏng toán THCS kèm quy trình 4 bước và khóa đối tượng.
2. **Lõi trạng thái phản ứng `core/property` & Khung `ExperimentRunner` 4 bước POE có cổng**: Máy trạng thái sư phạm *Dự đoán → Thử nghiệm → Quan sát → Kết luận* kết hợp bộ đọc số chuẩn Việt Nam (dấu phẩy thập phân `,`, phân số, dung sai).
3. **Đồ thị phụ thuộc hình học `DependencyGraph` & Bộ giải ràng buộc**: Thuật toán kiểm tra chu trình, thu thập nhánh con bị ảnh hưởng và sắp xếp tô-pô Kahn xử lý đồ thị hình thoi không tính lặp, kèm trình phát lại từng bước dựng hình.
4. **Hệ thống 5 `EngineAdapter` & Cây bản lề trải hình 3D (`HingeTree`)**: Bao gồm hoạt ảnh trải phẳng liên tục các khối đa diện/tròn xoay bám sát SGK Toán 6–9 GDPT 2018 và bộ sinh giả ngẫu nhiên `Mulberry32` có hạt giống.
5. **Trình tạo bài kéo-thả không cần code (`ExperimentBuilder`)**: Giao diện dành cho giáo viên và học sinh Việt Nam tự biên soạn, khóa đối tượng và cải biên (`Fork`) bài thí nghiệm.
6. **Toàn bộ Hệ thống Backend Modular Monolith (Java 21 + Spring Boot 3)**: Xác thực JWT rotation, lưu trữ phiên bản bất biến `ExperimentVersion` (JSONB), giao bài – chấm điểm tự động, thống kê nhận thức sai lầm (`Analytics`) và đồng bộ tham số trình chiếu qua WebSocket STOMP.
7. **Bộ học liệu mẫu Tiếng Việt (10–15 bài thí nghiệm)**: Tự biên soạn mới 100% bám sát yêu cầu cần đạt của Chương trình GDPT 2018 (lớp 6–9), không dịch hay trích dẫn bài từ Mathigon/GeoGebra.
