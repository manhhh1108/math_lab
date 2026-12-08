package vn.mathlab.auth;

import java.time.Clock;
import java.time.Instant;
import org.springframework.security.oauth2.jwt.JwsHeader;
import org.springframework.security.oauth2.jwt.JwtClaimsSet;
import org.springframework.security.oauth2.jwt.JwtEncoder;
import org.springframework.security.oauth2.jwt.JwtEncoderParameters;
import org.springframework.stereotype.Service;
import vn.mathlab.user.UserAccount;

/**
 * Ký access token JWT ngắn hạn (ADR-0004 §2.2).
 *
 * <p>Access token cố ý sống ngắn (mặc định 15 phút) vì nó <em>stateless</em> —
 * máy chủ không tra cứu gì khi xác thực nên cũng không thu hồi được giữa chừng.
 * Việc thu hồi thật sự nằm ở refresh token (xem {@link RefreshTokenService}).
 */
@Service
class AccessTokenService {

	/** Tên claim chứa vai trò, dùng lại ở {@link SecurityConfig} khi đọc quyền. */
	static final String ROLE_CLAIM = "role";

	private final JwtEncoder encoder;
	private final AuthProperties properties;
	private final Clock clock;

	AccessTokenService(JwtEncoder encoder, AuthProperties properties, Clock clock) {
		this.encoder = encoder;
		this.properties = properties;
		this.clock = clock;
	}

	/**
	 * @param account người dùng đã xác thực thành công
	 * @return access token đã ký và thời điểm hết hạn
	 */
	IssuedAccessToken issue(UserAccount account) {
		Instant now = clock.instant();
		Instant expiresAt = now.plus(properties.accessTokenTtl());

		JwtClaimsSet claims = JwtClaimsSet.builder()
				.issuer(properties.issuer())
				.issuedAt(now)
				.expiresAt(expiresAt)
				.subject(account.id().toString())
				// Không ghi email vào token: tài khoản do giáo viên tạo không có email, và
				// token đi qua nhiều nơi nên càng ít thông tin cá nhân càng tốt.
				.claim("name", account.fullName())
				.claim(ROLE_CLAIM, account.role().name())
				.build();

		String token = encoder
				.encode(JwtEncoderParameters.from(JwsHeader.with(SecurityConfig.JWS_ALGORITHM)
						.build(), claims))
				.getTokenValue();

		return new IssuedAccessToken(token, expiresAt);
	}

	/**
	 * @param value     chuỗi JWT
	 * @param expiresAt thời điểm hết hạn, để client chủ động làm mới trước
	 */
	record IssuedAccessToken(String value, Instant expiresAt) {
	}
}
