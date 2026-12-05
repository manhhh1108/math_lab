import { Library } from './Library.tsx'

/**
 * Chế độ dùng thử: học sinh, giáo viên hay giám khảo mở được mọi bài mẫu mà
 * không cần tài khoản.
 *
 * <p>Bài mẫu nằm sẵn trong mã giao diện và mô phỏng chạy hoàn toàn trên trình
 * duyệt, nên chế độ này **không gửi yêu cầu nào tới máy chủ**. Nhờ vậy nó chạy
 * được cả trên một trang tĩnh không có backend (Cloudflare Pages, xem
 * docs/dua-len-mang.md). Đổi lại, bài làm không được lưu, không có lớp học,
 * nộp bài hay trình chiếu.
 *
 * @param canSignIn có máy chủ để đăng nhập không; bản dựng tĩnh thì không
 */
export function TryOut({ canSignIn }: { canSignIn: boolean }) {
  return (
    <>
      <p className="mx-auto max-w-6xl px-4 pt-4 text-sm text-muted">
        Em đang dùng thử: bài làm không được lưu.{' '}
        {canSignIn ? (
          <>
            Muốn vào lớp và nộp bài, hãy{' '}
            <a href="/" className="font-semibold text-accent underline">
              Đăng nhập
            </a>
            .
          </>
        ) : (
          'Muốn vào lớp và nộp bài, em hỏi thầy cô địa chỉ MathLab VN của trường.'
        )}
      </p>
      <Library guest />
    </>
  )
}
