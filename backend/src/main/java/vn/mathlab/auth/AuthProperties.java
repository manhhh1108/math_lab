package vn.mathlab.auth;

import java.time.Duration;
import org.springframework.boot.context.properties.ConfigurationProperties;

/**
 * Cấu hình xác thực (ADR-0004 §2.2).
 *
 * @param jwtSecret       khoá bí mật ký access token bằng HS256; tối thiểu 32 ký tự
 * @param issuer          giá trị claim {@code iss}
 * @param accessTokenTtl  tuổi thọ access token — ngắn vì không thu hồi được
 * @param refreshTokenTtl tuổi thọ refresh token
 * @param teacherCode     mã phải nhập khi đăng ký giáo viên; để trống là tắt đăng ký giáo viên
 */
@ConfigurationProperties(prefix = "mathlab.auth")
public record AuthProperties(String jwtSecret, String issuer, Duration accessTokenTtl,
		Duration refreshTokenTtl, String teacherCode) {

	/** Độ dài tối thiểu của khoá HS256 theo RFC 7518 §3.2 (256 bit). */
	private static final int MIN_SECRET_LENGTH = 32;

	public AuthProperties {
		if (jwtSecret == null || jwtSecret.length() < MIN_SECRET_LENGTH) {
			throw new IllegalStateException(
					"mathlab.auth.jwt-secret phải có ít nhất " + MIN_SECRET_LENGTH
							+ " ký tự. Hãy đặt biến môi trường MATHLAB_JWT_SECRET.");
		}
		if (accessTokenTtl == null || accessTokenTtl.isZero() || accessTokenTtl.isNegative()) {
			throw new IllegalStateException("mathlab.auth.access-token-ttl phải là khoảng dương.");
		}
		if (refreshTokenTtl == null || refreshTokenTtl.compareTo(accessTokenTtl) <= 0) {
			throw new IllegalStateException(
					"mathlab.auth.refresh-token-ttl phải dài hơn access-token-ttl.");
		}
	}
}
