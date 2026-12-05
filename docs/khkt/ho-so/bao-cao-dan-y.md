# Dàn ý báo cáo dự án KHKT

Lĩnh vực đề xuất: Phần mềm hệ thống. Nhóm cần đối chiếu với mẫu báo cáo của cuộc thi năm dự thi; dàn ý này chỉ gợi ý nội dung cho từng phần.

Chỗ ghi **[cần số liệu]** phải chờ kết quả thực nghiệm, không viết trước.

## 1. Lí do chọn đề tài

- Học sinh THCS thường học thuộc công thức mà không tự kiểm chứng.
- Công cụ sẵn có (GeoGebra, PhET) mạnh về mô phỏng nhưng không buộc học sinh dự đoán trước và không cho giáo viên biết cả lớp nghĩ sai ở đâu. Nguồn: [`docs/research/00-tong-hop.md`](../../research/00-tong-hop.md).

## 2. Câu hỏi nghiên cứu và mục tiêu

- Câu hỏi: như trong [kế hoạch thực nghiệm](thuc-nghiem-su-pham.md).
- Mục tiêu kĩ thuật: một trang web chạy trên máy tính phòng tin học và điện thoại, có quy trình bốn bước, lớp học, và công cụ soạn bài không cần lập trình.

## 3. Phương pháp

1. Nghiên cứu mã nguồn 5 dự án mở để học kiến trúc, rồi tự viết lại. Bảng minh bạch: [`THIRD_PARTY.md`](../../../THIRD_PARTY.md).
2. Thiết kế: bản mô tả bài thí nghiệm dùng chung cho trình duyệt và máy chủ; 6 bộ mô phỏng sau một giao diện chung.
3. Kiểm thử tự động: hơn 400 bài kiểm tra phía trình duyệt và hơn 160 phía máy chủ, chạy lại mỗi lần sửa code.
4. Thực nghiệm sư phạm: hai lớp, kiểm tra trước và sau.

## 4. Sản phẩm

- 23 bài mẫu cho lớp 6–9, trong đó 7 bài hình không gian 3D.
- Nhật ký thử nghiệm và dấu hiệu tư duy cho giáo viên.
- Lớp học, giao bài, chấm tự động, thống kê dự đoán.
- Công cụ soạn bài, lịch sử phiên bản, trình chiếu đồng bộ.

## 5. Phần tự phát triển

Liệt kê theo mục 3 của `THIRD_PARTY.md`. Với mỗi phần, chỉ ra file mã nguồn và một bài kiểm tra chứng minh nó chạy đúng.

## 6. Kết quả

- Kĩ thuật: số bài kiểm tra tự động, kết quả quét 18 bài ở khổ điện thoại, thử triển khai bằng Docker.
- Sư phạm: **[cần số liệu]** bảng ở mục 6 của kế hoạch thực nghiệm.

## 7. Hạn chế

Chép từ mục 8 của [`docs/trien-khai.md`](../../trien-khai.md) và mục 8 của kế hoạch thực nghiệm. Ban giám khảo đánh giá cao nhóm tự nêu được hạn chế.

## 8. Hướng phát triển

- Thêm bài cho các chương còn thiếu.
- Chuyển phiên đăng nhập sang cookie an toàn hơn.
- Thực nghiệm ở nhiều trường, nhiều nội dung.

## 9. Tài liệu tham khảo

Chương trình GDPT 2018 môn Toán; sách giáo khoa Toán 6–9 đang dùng ở trường; 5 kho mã nguồn đã nghiên cứu kèm giấy phép.
