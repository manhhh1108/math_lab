package vn.mathlab.user;

import java.util.UUID;

/**
 * Hồ sơ người dùng mà các module khác được phép nhìn thấy.
 *
 * <p>Cố ý <strong>không</strong> có trường mật khẩu: chuỗi băm mật khẩu không
 * bao giờ rời khỏi module {@code user}. Module {@code auth} chỉ hỏi
 * "đúng mật khẩu không?" chứ không tự cầm chuỗi băm đi so sánh.
 *
 * @param id       định danh người dùng
 * @param email    email đăng nhập, đã chuẩn hoá về chữ thường; trống với tài khoản do giáo viên tạo
 * @param username tên đăng nhập của tài khoản do giáo viên tạo; trống nếu em tự đăng ký
 * @param fullName họ tên đầy đủ hiển thị trên giao diện
 * @param role     vai trò quyết định quyền hạn
 * @param active   tài khoản còn hiệu lực hay đã bị khoá
 */
public record UserAccount(UUID id, String email, String username, String fullName, UserRole role,
		boolean active) {
}
