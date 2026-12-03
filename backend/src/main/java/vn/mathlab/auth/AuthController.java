package vn.mathlab.auth;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import vn.mathlab.auth.AuthDtos.LoginRequest;
import vn.mathlab.auth.AuthDtos.RefreshRequest;
import vn.mathlab.auth.AuthDtos.RegisterRequest;
import vn.mathlab.auth.AuthDtos.TokenResponse;
import vn.mathlab.auth.AuthDtos.UserSummary;
import vn.mathlab.common.CurrentUser;

/** API xác thực (ADR-0004 §2.2). */
@RestController
@RequestMapping("/api/auth")
@Tag(name = "Xác thực")
class AuthController {

	/** Độ dài tối đa của User-Agent được lưu làm mô tả thiết bị. */
	private static final int MAX_DEVICE_LENGTH = 255;

	private final AuthService authService;
	private final CurrentUser currentUser;

	AuthController(AuthService authService, CurrentUser currentUser) {
		this.authService = authService;
		this.currentUser = currentUser;
	}

	@PostMapping("/register")
	@ResponseStatus(HttpStatus.CREATED)
	@Operation(summary = "Đăng ký tài khoản giáo viên hoặc học sinh")
	@ApiResponse(responseCode = "201", description = "Tạo tài khoản và đăng nhập luôn")
	@ApiResponse(responseCode = "409", description = "Email đã được đăng ký")
	TokenResponse register(@Valid @RequestBody RegisterRequest request,
			HttpServletRequest httpRequest) {
		return authService.register(request, deviceOf(httpRequest));
	}

	@PostMapping("/login")
	@Operation(summary = "Đăng nhập, trả về access token và refresh token")
	@ApiResponse(responseCode = "401", description = "Sai email hoặc mật khẩu")
	TokenResponse login(@Valid @RequestBody LoginRequest request,
			HttpServletRequest httpRequest) {
		return authService.login(request, deviceOf(httpRequest));
	}

	@PostMapping("/refresh")
	@Operation(summary = "Làm mới phiên; refresh token cũ bị thu hồi ngay (rotation)")
	@ApiResponse(responseCode = "401", description = "Token sai, hết hạn hoặc đã dùng rồi")
	TokenResponse refresh(@Valid @RequestBody RefreshRequest request,
			HttpServletRequest httpRequest) {
		return authService.refresh(request.refreshToken(), deviceOf(httpRequest));
	}

	@PostMapping("/logout")
	@ResponseStatus(HttpStatus.NO_CONTENT)
	@Operation(summary = "Đăng xuất khỏi thiết bị hiện tại")
	void logout(@Valid @RequestBody RefreshRequest request) {
		authService.logout(request.refreshToken());
	}

	@PostMapping("/logout-everywhere")
	@ResponseStatus(HttpStatus.NO_CONTENT)
	@Operation(summary = "Đăng xuất khỏi mọi thiết bị (dùng khi nghi ngờ lộ mật khẩu)")
	void logoutEverywhere() {
		authService.logoutEverywhere(currentUser.requireId());
	}

	@GetMapping("/me")
	@Operation(summary = "Hồ sơ của người đang đăng nhập")
	UserSummary me() {
		return authService.currentUser(currentUser.requireId());
	}

	/** Mô tả thiết bị để người dùng nhận ra phiên lạ trong danh sách đăng nhập. */
	private static String deviceOf(HttpServletRequest request) {
		String userAgent = request.getHeader("User-Agent");
		if (userAgent == null || userAgent.isBlank()) {
			return null;
		}
		return userAgent.length() <= MAX_DEVICE_LENGTH ? userAgent
				: userAgent.substring(0, MAX_DEVICE_LENGTH);
	}
}
