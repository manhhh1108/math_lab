package vn.mathlab.auth;

import com.fasterxml.jackson.annotation.JsonAlias;
import io.swagger.v3.oas.annotations.media.Schema;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import java.time.Instant;
import java.util.UUID;
import vn.mathlab.user.UserRole;

/**
 * Các DTO của module {@code auth}.
 *
 * <p>Gom vào một lớp bao vì chúng chỉ là cấu trúc dữ liệu nhỏ đi liền nhau;
 * tách thành chín file rời chỉ làm loãng cây thư mục.
 */
final class AuthDtos {

	private AuthDtos() {
	}

	/**
	 * @param email       email đăng nhập
	 * @param password    mật khẩu, tối thiểu 8 ký tự
	 * @param fullName    họ tên hiển thị
	 * @param role        vai trò đăng ký
	 * @param school bắt buộc khi đăng ký giáo viên
	 */
	record RegisterRequest(
			@NotBlank(message = "Vui lòng nhập email.")
			@Email(message = "Email không đúng định dạng.")
			@Size(max = 255, message = "Email quá dài.")
			String email,

			@NotBlank(message = "Vui lòng nhập mật khẩu.")
			@Size(min = 8, max = 72,
					message = "Mật khẩu phải từ 8 đến 72 ký tự.")
			String password,

			@NotBlank(message = "Vui lòng nhập họ tên.")
			@Size(min = 2, max = 255, message = "Họ tên phải từ 2 đến 255 ký tự.")
			String fullName,

			@Schema(description = "TEACHER hoặc STUDENT")
			UserRole role,

			@Size(max = 255) String school) {
	}

	/**
	 * @param login    email, hoặc tên đăng nhập của tài khoản do giáo viên tạo. Vẫn nhận tên
	 *                 trường cũ {@code email} để các kịch bản và bản cài đặt cũ không hỏng.
	 * @param password mật khẩu
	 */
	record LoginRequest(
			@JsonAlias("email")
			@Schema(description = "Email hoặc tên đăng nhập")
			@NotBlank(message = "Vui lòng nhập email hoặc tên đăng nhập.") String login,
			@NotBlank(message = "Vui lòng nhập mật khẩu.") String password) {
	}

	/**
	 * @param refreshToken refresh token nhận được ở lần đăng nhập gần nhất
	 */
	record RefreshRequest(
			@NotBlank(message = "Thiếu refresh token.") String refreshToken) {
	}

	/**
	 * Kết quả đăng nhập hoặc làm mới phiên.
	 *
	 * @param accessToken           JWT đính vào header Authorization
	 * @param accessTokenExpiresAt  thời điểm access token hết hạn
	 * @param refreshToken          token mới để lần sau làm mới (đã xoay vòng)
	 * @param user                  hồ sơ người dùng
	 */
	record TokenResponse(String accessToken, Instant accessTokenExpiresAt, String refreshToken,
			UserSummary user) {
	}

	/**
	 * @param id       định danh người dùng
	 * @param email    email đăng nhập; trống với tài khoản do giáo viên tạo
	 * @param username tên đăng nhập; trống nếu em tự đăng ký bằng email
	 * @param fullName họ tên hiển thị
	 * @param role     vai trò
	 */
	record UserSummary(UUID id, String email, String username, String fullName, UserRole role,
			vn.mathlab.user.TeacherRequests.Review teacherRequest) {
	}
}
