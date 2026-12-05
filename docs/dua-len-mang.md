# Đưa bản dùng thử lên Internet (Cloudflare Pages)

Tài liệu này dành cho nhóm. Làm xong, ai có đường link (hoặc quét mã QR trên poster) cũng mở được 23 bài mẫu trên điện thoại hay máy tính, không cần tài khoản.

## Bản dùng thử là gì

- Chỉ có **phần giao diện**: thư viện bài mẫu và mô phỏng, chạy hoàn toàn trên trình duyệt.
- **Không có máy chủ, không có database**: không đăng nhập, không lớp học, không nộp bài, không trình chiếu. Bài làm không được lưu, trên trang có ghi rõ điều đó.
- Trang **không gửi dữ liệu nào đi đâu cả**, nên không thu thập thông tin của học sinh. Điều này đã được kiểm tra tự động (mục 5).
- Muốn dùng đủ chức năng với lớp thật thì phải chạy bản đầy đủ trên máy chủ: xem [trien-khai.md](trien-khai.md).

Chọn Cloudflare Pages vì miễn phí, tải nhanh ở Việt Nam, và làm được với repo riêng tư (GitHub Pages thì phải trả phí cho repo riêng tư).

## 1. Dựng bản dùng thử

```powershell
cd frontend
npm ci
npm run build:dung-thu
```

Kết quả nằm trong thư mục `frontend/dist-dung-thu` (không đưa vào git). Lệnh này tạo thêm file `dung-thu/index.html` để đường dẫn `/dung-thu` trên mã QR mở được ở mọi kiểu trang tĩnh, kể cả khi Cloudflare tạo Worker thay vì Pages. Lệnh cũng tạo file `_headers` để điện thoại giữ sẵn các file JavaScript (tên file đổi theo nội dung mỗi lần dựng, nên cập nhật bài mới vẫn hiện ngay); kéo thả cả thư mục là Cloudflare tự đọc file này. Thử trên máy trước khi đưa lên:

```powershell
npx vite preview --outDir dist-dung-thu
```

## 2. Đưa lên lần đầu (kéo thả, dễ nhất)

1. Tạo tài khoản miễn phí tại `dash.cloudflare.com`. Người đứng tên nên là giáo viên hướng dẫn hoặc phụ huynh (điều khoản của Cloudflare yêu cầu đủ tuổi tự ký hợp đồng). Nên bật xác thực hai bước.
2. Menu trái: **Compute** → **Workers & Pages** → **Create application** → **Upload your static files**. (Giao diện Cloudflare hay đổi; không thấy thì gõ "Pages" vào ô Search.)
3. Đặt tên dự án, ví dụ `mathlab-vn`. Tên này thành địa chỉ trang: `https://mathlab-vn.pages.dev`. Nếu tên đã có người dùng, chọn tên khác.
4. Kéo cả thư mục `frontend/dist-dung-thu` vào ô tải lên rồi bấm **Deploy site**.
5. Mở địa chỉ vừa nhận được trên điện thoại để kiểm tra.

## 3. Cập nhật khi có bài mới

Dựng lại (mục 1), rồi vào dự án trên Cloudflare → **Create deployment** → kéo thư mục `dist-dung-thu` mới vào. Địa chỉ trang giữ nguyên, mã QR in rồi vẫn dùng được.

Hoặc dùng dòng lệnh (lần đầu sẽ mở trình duyệt để đăng nhập Cloudflare):

```powershell
cd frontend
npx wrangler pages deploy dist-dung-thu --project-name mathlab-vn
```

Muốn Cloudflare **tự dựng mỗi khi push lên GitHub**: trong dự án chọn kết nối với GitHub, rồi điền

| Mục | Giá trị |
|---|---|
| Root directory | `frontend` |
| Build command | `npm run build:dung-thu` |
| Build output directory | `dist-dung-thu` |
| Biến môi trường | `NODE_VERSION` = `22` |

Cách này phải cấp cho Cloudflare quyền đọc repo, nên hỏi giáo viên hướng dẫn trước.

## 4. Mã QR cho poster

Dùng địa chỉ `https://<tên-dự-án>.pages.dev/dung-thu`. Ở bản dùng thử, mọi đường dẫn đều vào thư viện bài mẫu, nhưng giữ đuôi `/dung-thu` thì sau này chuyển sang bản đầy đủ (có đăng nhập) mã QR vẫn đưa người xem thẳng vào chế độ dùng thử.

Tạo mã QR bằng bất kỳ công cụ nào, in thử và quét bằng hai, ba loại điện thoại trước khi in poster.

## 5. Đã kiểm tra những gì

- Test Vitest (`src/TryOut.test.tsx`): mở đủ 23 bài, chỉ có tab Bài mẫu, không có Trình chiếu hay Nộp bài, và **không có lần gọi `fetch` nào**; bản dựng dùng thử không hiện form đăng nhập.
- Mở bản dựng bằng trình duyệt ở khổ 360 px và 1280 px, chặn mọi yêu cầu ra khỏi trang: làm thử cả 23 bài, không có yêu cầu nào tới máy chủ, không tràn ngang, không lỗi. Một đường dẫn lạ cũng vào đúng thư viện.
- **Chưa thử:** đưa lên Cloudflare thật (cần tài khoản của nhóm).
