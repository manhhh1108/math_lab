import JXG from 'jsxgraph'

/**
 * Cấu hình JSXGraph dùng chung – mọi adapter phải import JXG từ đây.
 *
 * Mặc định JSXGraph chèn nhãn vào trang bằng `innerHTML`. Nhãn nằm trong đề bài
 * do người khác soạn và chia sẻ, nên đó là lỗ hổng XSS. `internal` vẽ nhãn bằng
 * chữ SVG thuần; `parse: false` tắt luôn việc chạy biểu thức nhúng trong nhãn.
 */
JXG.Options.text.display = 'internal'
JXG.Options.text.parse = false

export default JXG
