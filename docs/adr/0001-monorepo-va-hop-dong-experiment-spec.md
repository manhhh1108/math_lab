# ADR-0001: Cấu trúc Monorepo và Hợp đồng dữ liệu dùng chung (`ExperimentSpec` & OpenAPI)

- **Trạng thái**: Đề xuất (Chờ duyệt ở cuối GĐ0)
- **Ngày**: 2026-12-02
- **Nguồn học hỏi**:
  - `geogebra/geogebra` (`Construction.java#L1273-L1321`, `MyXMLio.java#L51-L76`): Tư tưởng tuần tự hóa toàn bộ bài toán động thành một tài liệu khai báo độc lập giao diện.

---

## 1. Bối cảnh & Vấn đề

Trong MathLab VN, một bài thí nghiệm (`ExperimentSpec`) vừa được tạo/chạy ở **Frontend (TypeScript/React)** vừa được lưu trữ (`JSONB`), phân quyền, tạo phiên bản và chấm điểm tự động ở **Backend (Java 21/Spring Boot)**. Nếu định nghĩa cấu trúc JSON thủ công riêng rẽ ở hai nơi:
1. Frontend sửa tên trường trong `steps.predict` nhưng Backend chưa cập nhật → lỗi runtime lúc nộp bài hoặc hỏng dữ liệu trong PostgreSQL.
2. Ngược lại, các REST DTO của Backend (`/api/experiments`, `/api/submissions`, ...) nếu viết tay `interface` bên TypeScript rất dễ lệch kiểu dữ liệu.

GeoGebra giải quyết lưu trữ bằng file `geogebra.xml` nén trong `.ggb` (`MyXMLio.java`), rất đầy đủ nhưng nặng nề, khó truy vấn trực tiếp bên trong cơ sở dữ liệu quan hệ và khó kiểm tra schema bằng công cụ hiện đại.

---

## 2. Quyết định

1. **Tổ chức Monorepo thống nhất**:
   ```text
   /frontend     React + TypeScript + Vite + TailwindCSS
   /backend      Java 21 + Spring Boot 3.x (Maven)
   /contracts    JSON Schema chuẩn (Draft 2020-12 / Draft-07) của ExperimentSpec & AnswerPayload
   /docs         research/, adr/, interview/, khkt/
   ```
2. **Chiều chuẩn hóa `ExperimentSpec` (Frontend Zod → `/contracts` → Backend Validator)**:
   - Định nghĩa `ExperimentSpecSchema` bằng **Zod** (sử dụng discriminated union theo trường `engine`: `"graph2d" | "geometry2d" | "solid3d" | "statistics" | "probability"`).
   - Script build dùng `zod-to-json-schema` xuất tự động ra `/contracts/experiment-spec.schema.json`.
   - Backend Spring Boot đọc schema này từ `/contracts` (hoặc copy vào classpath lúc build Maven) và dùng thư viện **`com.networknt:json-schema-validator`** để kiểm tra chặt mọi `ExperimentSpec` trước khi lưu vào cột `JSONB` của PostgreSQL.
3. **Chiều chuẩn hóa REST API (Backend OpenAPI → Frontend TypeScript Client)**:
   - Backend dùng `springdoc-openapi` sinh đặc tả OpenAPI 3.1 chuẩn xác từ Java `record` DTO và `@RestController`.
   - Frontend dùng công cụ sinh kiểu tự động (`openapi-typescript` + `openapi-fetch`) tạo client gọi API an toàn kiểu 100% lúc biên dịch.

```mermaid
flowchart LR
    Zod["Zod Schema (frontend)"] -->|"zod-to-json-schema"| Contract["/contracts/experiment-spec.schema.json"]
    Contract -->|"networknt validator"| BE["Spring Boot Backend"]
    BE -->|"PostgreSQL JSONB"| DB[("PostgreSQL 16")]
    BE -->|"springdoc-openapi"| OAS["openapi.json"]
    OAS -->|"openapi-typescript"| TSClient["Typed API Client (frontend)"]
```

---

## 3. Hệ quả

- **Ưu điểm**: Không bao giờ lệch cấu trúc dữ liệu giữa React và Spring Boot; kiểm tra hợp lệ ở cả hai đầu (client báo lỗi tức thì trên UI, server chặn dữ liệu bẩn qua API); rất ấn tượng khi trình bày quy trình kỹ thuật phần mềm trước ban giám khảo KHKT và nhà tuyển dụng Java.
- **Nhược điểm / Lưu ý**: Cần thêm 1 bước kiểm tra trong GitHub Actions CI đảm bảo file `/contracts/experiment-spec.schema.json` luôn đồng bộ với mã nguồn Zod mới nhất.
