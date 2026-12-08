package vn.mathlab.user;

/**
 * Tài khoản học sinh vừa được giáo viên tạo, kèm mật khẩu gốc.
 *
 * <p>Mật khẩu gốc chỉ tồn tại trong bộ nhớ đúng một lần để in lên phiếu; cơ sở dữ liệu chỉ
 * giữ chuỗi băm, nên mất phiếu thì giáo viên phải cấp mật khẩu mới chứ không xem lại được.
 *
 * @param account     hồ sơ vừa tạo
 * @param rawPassword mật khẩu gốc để in phiếu
 */
public record ManagedStudent(UserAccount account, String rawPassword) {
}
