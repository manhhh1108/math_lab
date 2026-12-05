# Chạy MathLab VN ở hội thi khi không có Internet

Tài liệu này dành cho nhóm trình diễn. Toàn bộ hệ thống chạy trên một laptop Windows; điện thoại của giám khảo vào cùng một mạng wifi với laptop là dùng được, không cần Internet.

> Đây là bản chạy thử, không dùng cho máy chủ thật. Muốn đưa lên máy chủ của trường, xem [trien-khai.md](trien-khai.md).

## 1. Ở nhà, tối hôm trước (cần Internet)

1. Cài **Docker Desktop**, mở lên và chờ biểu tượng cá voi ở góc màn hình hết nhấp nháy.
2. Lấy mã nguồn về laptop (hoặc `git pull` nếu đã có).
3. Mở PowerShell trong thư mục dự án và chạy:

   ```powershell
   powershell -ExecutionPolicy Bypass -File deploy\demo\chuan-bi.ps1
   ```

   Lần đầu mất 5–10 phút. Kết quả là file `deploy\demo\mathlab-demo.tar` (khoảng 650 MB) chứa mọi thứ cần để chạy.
4. Bấm đúp `deploy\demo\chay.cmd` để chạy thử một lần. Mở `http://localhost:5173` và đăng nhập bằng tài khoản ở mục 3.
5. Chép cả thư mục dự án (có file `.tar`) sang USB để dự phòng. Nếu laptop hỏng, chỉ cần một laptop Windows khác đã cài Docker Desktop là chạy được từ USB, không cần mạng.

## 2. Ở hội thi

1. **Chuẩn bị mạng.** Wifi của hội thi thường chặn các máy nói chuyện với nhau, nên đừng dùng. Hãy phát wifi từ một điện thoại của nhóm (tắt dữ liệu di động cũng được) hoặc dùng router bỏ túi. Cho laptop và điện thoại giám khảo vào cùng mạng đó.
2. Mở **Docker Desktop**, chờ nó sẵn sàng.
3. Bấm đúp **`deploy\demo\chay.cmd`**. Khoảng một phút sau, cửa sổ in ra:

   ```
   ================ MathLab VN đã sẵn sàng ================
   Trên laptop:   http://localhost:5173
   Trên điện thoại (cùng wifi): http://192.168.1.29:5173
   ```

   Địa chỉ điện thoại trên máy của các em sẽ khác. Viết nó lên giấy hoặc chiếu lên màn hình cho giám khảo gõ.
4. Lần đầu, Windows có thể hỏi có cho Docker nhận kết nối không. Chọn **cho phép trên mạng riêng (Private)**.
5. Xong buổi: chạy `deploy\demo\chay.cmd -Dung`. Dữ liệu vẫn giữ lại cho lần sau.

**Đổi mạng wifi thì phải chạy lại `chay.cmd`.** Địa chỉ IP của laptop đổi theo mạng, và máy chủ chỉ cho trình chiếu đồng bộ chạy từ những địa chỉ nó biết lúc khởi động.

## 3. Tài khoản mẫu

`chay.cmd` tự tạo các tài khoản dưới đây (chạy nhiều lần cũng không tạo trùng). Mật khẩu chung: **`TrinhDien-2026`**.

| Vai trò | Email |
|---|---|
| Giáo viên | `giaovien@demo.mathlab.vn` |
| Học sinh | `hocsinh1@demo.mathlab.vn`, `hocsinh2@…`, `hocsinh3@…` |

Cả ba học sinh đã ở sẵn trong **Lớp trình diễn**; mã vào lớp in ở cuối cửa sổ. Giám khảo muốn tự đăng ký tài khoản mới cũng được.

Script **chỉ tạo tài khoản và lớp, không tạo bài nộp hay điểm nào**. Số liệu thực nghiệm sư phạm phải lấy từ học sinh thật, không lấy từ máy trình diễn.

## 4. Gặp sự cố

| Hiện tượng | Cách xử lý |
|---|---|
| "Docker chưa chạy" | Mở Docker Desktop, chờ cá voi hết nhấp nháy rồi chạy lại. |
| "Thiếu ảnh Docker" | Chép `mathlab-demo.tar` từ USB vào thư mục `deploy\demo` rồi chạy lại. |
| Cổng 5173 đang bận | `deploy\demo\chay.cmd -Cong 8000`, rồi dùng cổng 8000 trong địa chỉ. |
| Laptop mở được nhưng điện thoại không | Kiểm tra hai máy cùng wifi; thử wifi phát từ điện thoại thay cho wifi hội thi; xem tường lửa Windows (bước 2.4). |
| Trình chiếu không đồng bộ sang điện thoại | Thường do đã đổi wifi sau khi chạy. Chạy lại `chay.cmd`. |
| Sau 3 phút vẫn chưa sẵn sàng | Xem lỗi: `docker logs mathlab-backend`. |

## 5. Đã kiểm tra những gì

- Xoá hết ảnh Docker trên máy rồi chạy `chay.cmd`: script tự nạp từ `mathlab-demo.tar` và khởi động với `--no-build --pull never`, tức Docker không tải gì từ mạng.
- Chạy lại nhiều lần: vẫn một lớp, cùng mã, ba học sinh.
- Trình duyệt giả lập điện thoại vào bằng IP wifi của laptop: đăng nhập, mở bài, làm thí nghiệm được; WebSocket trình chiếu mở được. Đối chứng: trang mở từ một địa chỉ không có trong danh sách bị chặn đúng như thiết kế.
- **Chưa thử:** điện thoại thật, và ngắt hẳn Internet của laptop. Nhóm nên tự thử một lần trước hội thi: tắt wifi Internet, bật điểm phát của điện thoại, làm lại mục 2.
