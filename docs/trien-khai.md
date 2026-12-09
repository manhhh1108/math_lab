# Đưa MathLab VN lên một máy chủ

Tài liệu này dành cho người cài đặt (giáo viên tin học hoặc học sinh trong nhóm). Làm theo từ trên xuống là có trang web chạy bằng HTTPS, kèm cách sao lưu.

Toàn bộ quy trình đã được chạy thử trên máy cá nhân bằng Docker ngày 05/12/2026, với địa chỉ `http://127.0.0.1`. **Chưa** thử trên máy chủ thuê thật và chưa thử xin chứng chỉ HTTPS thật.

## 1. Cần chuẩn bị

| Thứ cần có | Ghi chú |
|---|---|
| Một máy chủ Linux, RAM từ 2 GB | Máy thuê (VPS) hoặc một máy tính của trường bật liên tục |
| Docker và Docker Compose bản 2.24 trở lên | Kiểm tra bằng `docker compose version` |
| Một tên miền trỏ về máy chủ | Ví dụ `toan.truong.edu.vn`. Cần để có HTTPS |
| Cổng 80 và 443 mở ra Internet | Cổng 80 dùng để xin chứng chỉ |

Chỉ dùng trong mạng nội bộ của trường thì không cần tên miền: đặt `MATHLAB_SITE=http://<địa chỉ IP của máy chủ>`. Khi đó trang chạy bằng HTTP, mật khẩu đi trên mạng không được mã hoá, nên chỉ dùng trong mạng tin cậy.

## 2. Cài đặt

```bash
git clone https://github.com/manhhh1108/math_lab.git
cd math_lab
cp deploy/env.production.example .env
openssl rand -base64 48        # chép kết quả vào MATHLAB_JWT_SECRET
nano .env                      # điền ba giá trị
```

Ba giá trị trong `.env`:

| Biến | Ý nghĩa |
|---|---|
| `MATHLAB_SITE` | Địa chỉ đầy đủ của trang, ví dụ `https://toan.truong.edu.vn` |
| `MATHLAB_JWT_SECRET` | Khoá ký phiên đăng nhập. Ai có khoá này thì giả được mọi tài khoản |
| `MATHLAB_DB_PASSWORD` | Mật khẩu database. Đặt xong lần đầu thì đừng đổi trong `.env` nữa |

Khởi động:

```bash
docker compose -f docker-compose.yml -f docker-compose.prod.yml --profile full up -d --build
```

Lần đầu mất khoảng 5–10 phút để build. Sau đó mở `MATHLAB_SITE` trên trình duyệt.

## 3. Hệ thống gồm những gì

```mermaid
flowchart LR
    U[Trình duyệt] -->|80, 443| C[Caddy: HTTPS]
    C --> N[nginx: trang web tĩnh]
    N -->|/api, /ws| B[Backend Spring Boot]
    B --> D[(PostgreSQL)]
    B --> R[(Redis)]
```

Chỉ Caddy mở cổng ra ngoài. Database, Redis và backend chỉ nói chuyện với nhau trong mạng riêng của Docker.

## 4. Máy chủ từ chối khởi động

Ở chế độ chạy thật, backend **cố ý dừng** nếu còn dùng giá trị mặc định có trên GitHub. Xem lý do bằng:

```bash
docker logs mathlab-backend 2>&1 | grep -A5 "chưa an toàn"
```

Thông báo liệt kê mọi biến cần sửa trong một lần. Sửa `.env` rồi chạy lại lệnh khởi động. Lưu ý: `MATHLAB_SITE` không được chứa `localhost`; muốn thử trên chính máy mình thì dùng `http://127.0.0.1`.

## 5. Sao lưu và khôi phục

```bash
export COMPOSE_FILE=docker-compose.yml:docker-compose.prod.yml COMPOSE_PROFILES=full
sh deploy/backup.sh                      # tạo backups/mathlab-<ngày-giờ>.sql.gz
sh deploy/restore.sh backups/<tên file>  # GHI ĐÈ dữ liệu hiện có
```

Nên sao lưu mỗi đêm bằng `cron` và chép file ra một máy khác: bản sao lưu nằm cùng ổ đĩa với database thì hỏng ổ đĩa là mất cả hai.

```cron
0 2 * * * cd /duong-dan/math_lab && COMPOSE_FILE=docker-compose.yml:docker-compose.prod.yml COMPOSE_PROFILES=full sh deploy/backup.sh
```

Redis chỉ chứa cache và bộ đếm, mất cũng không sao, nên không cần sao lưu.

## 6. Cập nhật bản mới

```bash
sh deploy/backup.sh
git pull
docker compose -f docker-compose.yml -f docker-compose.prod.yml --profile full up -d --build
```

Thay đổi cấu trúc database được Flyway tự chạy khi backend khởi động.

## 7. Kiểm tra sau khi cài

1. Mở trang bằng `https://`, trình duyệt hiện ổ khoá.
2. Đăng ký giáo viên bằng tên trường, kiểm tra trạng thái chờ duyệt, rồi dùng tài khoản quản trị để duyệt và tải lại trang của giáo viên.
3. Lưu một bài mẫu, bấm "Trình chiếu", mở link trên điện thoại: kéo thanh trượt thì điện thoại đổi theo.
4. Từ một máy khác, `http://<máy chủ>:8080` và cổng 5432 phải không vào được.

## 8. Hạn chế đã biết

- Refresh token lưu trong `localStorage` của trình duyệt, chưa chuyển sang cookie `HttpOnly` (ADR-0004 §4.4).
- Đáp án của 23 bài mẫu nằm trong mã trang web. Khi lấy điểm, hãy giao bài tự soạn hoặc đã đổi số.
- Phiên trình chiếu lưu trong bộ nhớ của một máy chủ: khởi động lại backend là các phiên đang mở bị đóng.
- Chỉ chạy được một bản backend, chưa hỗ trợ nhiều máy chủ sau bộ cân bằng tải.

## Quản trị viên đầu tiên

Chủ VPS tự đăng ký một tài khoản học sinh bằng email và mật khẩu riêng. Kiểm tra bằng cách đăng nhập rồi chạy trên VPS:

    docker exec -it mathlab-db sh -c 'psql -U "$POSTGRES_USER" -d "$POSTGRES_DB"'

Trong psql, thay email bằng tài khoản vừa tạo:

    UPDATE users SET role = 'ADMIN', updated_at = now()
    WHERE email = 'dia-chi-cua-ban@example.com' AND role = 'STUDENT' AND active
    RETURNING id, email, role;

Khi nhận UPDATE 1, đăng nhập lại và mở trang chủ để duyệt hoặc từ chối. Người đăng ký giáo viên có thể tải lại trang để nhận kết quả và quyền mới.
