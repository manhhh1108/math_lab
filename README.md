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
6. **Lớp học trực tuyến**: Vào lớp bằng mã `joinCode`, giao bài, nộp bài, chấm tự động và phân tích thống kê sai lầm dự đoán của cả lớp.
7. **Chế độ trình chiếu đồng bộ (`WebSocket`)**: Giáo viên kéo thanh trượt trên máy giảng viên, màn hình học sinh đồng bộ tức thì.

---

## 2. Cấu trúc Monorepo

```text
MathLab/
├── frontend/                 # React + TypeScript + Vite + TailwindCSS (bắt đầu từ GĐ1)
├── backend/                  # Java 21 + Spring Boot 3.x + PostgreSQL 16 + Redis (bắt đầu từ GĐ1)
├── contracts/                # JSON Schema của ExperimentSpec dùng chung FE & BE (bắt đầu từ GĐ1)
├── docs/
│   ├── research/             # Nghiên cứu mã nguồn các nền tảng toán học mở (GĐ0)
│   ├── adr/                  # Architecture Decision Records (GĐ0+)
│   ├── khkt/                 # Hỏi đáp bảo vệ KHKT & hướng dẫn thực nghiệm sư phạm
│   └── interview/            # Tài liệu ôn phỏng vấn Java Backend gắn với code thực tế
├── _refs/                    # Kho mã nguồn tham khảo chỉ đọc (đã thêm vào .gitignore)
├── THIRD_PARTY.md            # Danh mục thư viện, nguồn tham khảo, giấy phép & phần tự phát triển
└── README.md
```

---

## 3. Lộ trình phát triển theo giai đoạn

- [x] **GĐ0 – Nghiên cứu công nghệ & Kiến trúc** *(Hoàn thành tài liệu, chờ duyệt)*
- [ ] **GĐ1 – Nền tảng**: Khung dự án FE/BE, lõi `Property`, `ExperimentSpec` + `/contracts`, `ExperimentRunner` 4 bước, Docker Compose, Flyway V1, `ProblemDetail`, OpenAPI.
- [ ] **GĐ2 – Đồ thị hàm số + Xác thực**: `Graph2DAdapter` + 3 bài mẫu; JWT Access/Refresh, Security Filter Chain, `@PreAuthorize`.
- [ ] **GĐ3 – Hình học phẳng + Quản lý bài**: Đồ thị phụ thuộc DAG tự viết + `Geometry2DAdapter`; Experiment CRUD, JSONB, Schema Validator, Phiên bản, Fork, ShareLink, `@Version`.
- [ ] **GĐ4 – Hình không gian + Lớp học**: `Solid3DAdapter` + trải hình 3D; Classroom, Enrollment, Assignment, Submission chấm tự động `@Transactional`.
- [ ] **GĐ5 – Thống kê, Xác suất + Phân tích**: `StatisticsAdapter`, `ProbabilityAdapter` (PRNG có seed), mô phỏng Đại số; Analytics, Redis Cache-aside, tối ưu N+1 & Index.
- [ ] **GĐ6 – Trình tạo bài + Trình chiếu**: `ExperimentBuilder`, chế độ trình chiếu realtime; WebSocket STOMP, Rate limit, Testcontainers, CI.
- [ ] **GĐ7 – Hoàn thiện & Thực nghiệm sư phạm**: 10–15 bài mẫu bám SGK Toán 6–9, tối ưu di động, hướng dẫn triển khai & bộ hồ sơ KHKT.

---

## 4. Cách tra cứu tài liệu GĐ0 (Hiện tại)

GĐ0 chưa sinh mã nguồn sản phẩm để tập trung chuẩn hóa nghiên cứu và kiến trúc:
- Tổng hợp so sánh & khoảng trống nghiên cứu: [`docs/research/00-tong-hop.md`](docs/research/00-tong-hop.md)
- Phân tích từng nền tảng: [`jsxgraph.md`](docs/research/jsxgraph.md), [`mafs.md`](docs/research/mafs.md), [`phetsims.md`](docs/research/phetsims.md), [`mathigon.md`](docs/research/mathigon.md), [`geogebra.md`](docs/research/geogebra.md)
- Quyết định kiến trúc (ADR): [`docs/adr/`](docs/adr/)
- Câu hỏi hội đồng giám khảo KHKT GĐ0: [`docs/khkt/gd0-nghien-cuu.md`](docs/khkt/gd0-nghien-cuu.md)
- Ôn phỏng vấn Thiết kế hệ thống Backend GĐ0: [`docs/interview/gd0-kien-truc.md`](docs/interview/gd0-kien-truc.md)

*(Hướng dẫn chạy `docker compose up` và lệnh build/test của `/frontend` và `/backend` sẽ được cập nhật ngay khi triển khai GĐ1).*
