package vn.mathlab.auth;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.util.List;
import java.util.UUID;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import vn.mathlab.auth.AccessTokenService.IssuedAccessToken;
import vn.mathlab.auth.AuthDtos.LoginRequest;
import vn.mathlab.auth.AuthDtos.RegisterRequest;
import vn.mathlab.auth.AuthDtos.TokenResponse;
import vn.mathlab.auth.AuthDtos.UserSummary;
import vn.mathlab.auth.RefreshTokenService.RotatedToken;
import vn.mathlab.common.ApiErrorType;
import vn.mathlab.common.ApiException;
import vn.mathlab.common.FieldError;
import vn.mathlab.user.RegisterUserCommand;
import vn.mathlab.user.UserAccount;
import vn.mathlab.user.UserRole;
import vn.mathlab.user.UserService;

/**
 * Điều phối luồng xác thực: đăng ký, đăng nhập, làm mới phiên và đăng xuất.
 *
 * <p>Module này không tự quản lý mật khẩu — nó hỏi {@link UserService} và chỉ
 * nhận câu trả lời "đúng/sai" (xem ghi chú ở {@code UserAccount}).
 */
@Service
class AuthService {

	private final UserService userService;
	private final AccessTokenService accessTokenService;
	private final RefreshTokenService refreshTokenService;
	private final AuthProperties properties;

	AuthService(UserService userService, AccessTokenService accessTokenService,
			RefreshTokenService refreshTokenService, AuthProperties properties) {
		this.userService = userService;
		this.accessTokenService = accessTokenService;
		this.refreshTokenService = refreshTokenService;
		this.properties = properties;
	}

	@Transactional
	TokenResponse register(RegisterRequest request, String device) {
		UserRole role = request.role() == null ? UserRole.STUDENT : request.role();
		if (role == UserRole.ADMIN) {
			// Không ai được tự phong mình làm quản trị viên qua API công khai.
			throw new ApiException(ApiErrorType.ACCESS_DENIED, HttpStatus.FORBIDDEN,
					"Không thể tự đăng ký tài khoản quản trị viên.");
		}
		// Giáo viên xem được đáp án, nên học sinh không được tự phong mình làm giáo viên.
		if (role == UserRole.TEACHER && !isTeacherCode(request.teacherCode())) {
			throw new ApiException(ApiErrorType.VALIDATION_FAILED, HttpStatus.BAD_REQUEST,
					"Mã giáo viên không đúng.",
					List.of(new FieldError("teacherCode", "Hãy hỏi nhà trường để lấy mã.")));
		}

		UserAccount account = userService.register(new RegisterUserCommand(
				request.email(), request.password(), request.fullName(), role));
		return issueSession(account, device);
	}

	@Transactional
	TokenResponse login(LoginRequest request, String device) {
		UserAccount account = userService.verifyCredentials(request.login(), request.password())
				.orElseThrow(() -> new ApiException(ApiErrorType.INVALID_CREDENTIALS,
						HttpStatus.UNAUTHORIZED,
						// Cố ý không nói rõ sai email hay sai mật khẩu, để không
						// giúp kẻ tấn công dò ra email nào có thật.
						"Tên đăng nhập hoặc mật khẩu không đúng."));

		if (!account.active()) {
			throw new ApiException(ApiErrorType.ACCOUNT_DISABLED, HttpStatus.FORBIDDEN,
					"Tài khoản đã bị khoá. Vui lòng liên hệ giáo viên phụ trách.");
		}
		return issueSession(account, device);
	}

	@Transactional
	TokenResponse refresh(String refreshToken, String device) {
		RotatedToken rotated = refreshTokenService.rotate(refreshToken, device);
		UserAccount account = userService.findById(rotated.userId())
				.orElseThrow(() -> new ApiException(ApiErrorType.INVALID_REFRESH_TOKEN,
						HttpStatus.UNAUTHORIZED,
						"Phiên đăng nhập đã hết hiệu lực. Vui lòng đăng nhập lại."));

		if (!account.active()) {
			refreshTokenService.revokeAll(account.id());
			throw new ApiException(ApiErrorType.ACCOUNT_DISABLED, HttpStatus.FORBIDDEN,
					"Tài khoản đã bị khoá.");
		}

		IssuedAccessToken accessToken = accessTokenService.issue(account);
		return new TokenResponse(accessToken.value(), accessToken.expiresAt(), rotated.rawToken(),
				summarize(account));
	}

	@Transactional
	void logout(String refreshToken) {
		refreshTokenService.revoke(refreshToken);
	}

	@Transactional
	void logoutEverywhere(UUID userId) {
		refreshTokenService.revokeAll(userId);
	}

	@Transactional(readOnly = true)
	UserSummary currentUser(UUID userId) {
		return summarize(userService.getById(userId));
	}

	/** So sánh mất thời gian như nhau dù đúng hay sai, để không dò được từng ký tự. */
	private boolean isTeacherCode(String given) {
		String expected = properties.teacherCode();
		return given != null && expected != null && !expected.isBlank()
				&& MessageDigest.isEqual(given.strip().getBytes(StandardCharsets.UTF_8),
						expected.getBytes(StandardCharsets.UTF_8));
	}

	private TokenResponse issueSession(UserAccount account, String device) {
		IssuedAccessToken accessToken = accessTokenService.issue(account);
		String refreshToken = refreshTokenService.issue(account.id(), device);
		return new TokenResponse(accessToken.value(), accessToken.expiresAt(), refreshToken,
				summarize(account));
	}

	private static UserSummary summarize(UserAccount account) {
		return new UserSummary(account.id(), account.email(), account.username(), account.fullName(),
				account.role());
	}
}
