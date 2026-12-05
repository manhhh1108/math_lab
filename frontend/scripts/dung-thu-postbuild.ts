/**
 * Chạy sau `vite build --mode dung-thu`, hoàn thiện bản dùng thử cho trang tĩnh
 * (Cloudflare Workers/Pages, xem docs/dua-len-mang.md).
 *
 * 1. Chép index.html thành dung-thu/index.html. Không có máy chủ, đường dẫn
 *    /dung-thu (in trên mã QR của poster) chỉ mở được nếu nơi đặt trang biết trả
 *    index.html cho đường dẫn lạ. Cloudflare Workers ("Upload your static files")
 *    mặc định trả 404, nên tạo sẵn một file thật. Tài nguyên trong index.html dùng
 *    đường dẫn tuyệt đối (/assets/...) nên bản sao trong thư mục con vẫn nạp đúng.
 *
 * 2. Ghi file _headers: Cloudflare đọc file này để gắn header HTTP. File trong
 *    /assets/ có vân tay nội dung trong tên (index-Du-PCnPM.js), dựng lại là đổi
 *    tên, nên cho điện thoại giữ một năm mà không sợ dùng nhầm bản cũ. Lần vào sau
 *    khỏi tải lại ~140 KB, có ích với mạng 3G yếu. index.html thì không cache lâu,
 *    để bản mới đưa lên là học sinh thấy ngay. Bản đầy đủ có nginx.conf làm việc này.
 */
import { copyFileSync, mkdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'

const out = 'dist-dung-thu'

mkdirSync(join(out, 'dung-thu'), { recursive: true })
copyFileSync(join(out, 'index.html'), join(out, 'dung-thu', 'index.html'))
console.log('✓ Đã tạo dung-thu/index.html cho đường dẫn /dung-thu.')

writeFileSync(
  join(out, '_headers'),
  ['/assets/*', '  Cache-Control: public, max-age=31536000, immutable', ''].join('\n'),
)
console.log('✓ Đã tạo _headers: cache tài nguyên /assets/ một năm.')
