package vn.mathlab.auth;

import org.springframework.context.event.EventListener;
import org.springframework.stereotype.Component;
import vn.mathlab.user.PasswordResetEvent;

/**
 * Giáo viên cấp lại mật khẩu cho học sinh thì đăng xuất em đó khỏi mọi máy.
 *
 * <p>Dùng {@code @EventListener} thường (chạy ngay, trong cùng giao dịch) chứ không dùng
 * {@code @ApplicationModuleListener} (chạy sau khi giao dịch xong): đổi mật khẩu và thu hồi
 * phiên phải cùng thành công hoặc cùng thất bại. Nếu thu hồi chạy sau, sẽ có một khoảng hở
 * mà người đang cầm phiên cũ vẫn làm mới được.
 *
 * <p>Access token (JWT) đã phát vẫn dùng được tới khi hết hạn (vài phút), vì máy chủ không
 * lưu trạng thái của nó; refresh token thì bị thu hồi ngay.
 */
@Component
class PasswordResetListener {

	private final RefreshTokenService refreshTokens;

	PasswordResetListener(RefreshTokenService refreshTokens) {
		this.refreshTokens = refreshTokens;
	}

	@EventListener
	void onPasswordReset(PasswordResetEvent event) {
		refreshTokens.revokeAll(event.userId());
	}
}
