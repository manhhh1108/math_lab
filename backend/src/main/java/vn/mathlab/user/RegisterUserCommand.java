package vn.mathlab.user;

/**
 * Yêu cầu tạo tài khoản mới.
 *
 * <p>Ràng buộc hình thức (độ dài, định dạng email) được kiểm ở tầng web bằng
 * Bean Validation; record này chỉ chở dữ liệu đã sạch vào module.
 *
 * @param email       email đăng nhập
 * @param rawPassword mật khẩu gốc, sẽ được băm ngay trong {@link UserService}
 * @param fullName    họ tên đầy đủ
 * @param role        vai trò đăng ký
 */
public record RegisterUserCommand(String email, String rawPassword, String fullName,
		UserRole role) {
}
