package vn.mathlab.auth;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.security.SecureRandom;
import java.time.Clock;
import java.time.Instant;
import java.util.Base64;
import java.util.HexFormat;
import java.util.Optional;
import java.util.UUID;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import vn.mathlab.common.ApiErrorType;
import vn.mathlab.common.ApiException;

/**
 * Vòng đời refresh token: phát hành, xoay vòng và thu hồi (ADR-0004 §2.2).
 *
 * <p>Refresh token ở đây là chuỗi ngẫu nhiên <strong>mờ</strong> (opaque), không
 * phải JWT. Lý do: JWT tự chứng thực nên không thể thu hồi trước hạn, trong khi
 * yêu cầu nghiệp vụ là "đăng xuất phải thật sự đăng xuất". Chuỗi mờ tra trong
 * bảng nên thu hồi tức thì.
 *
 * <p><strong>Phát hiện tái sử dụng</strong>: mỗi lần làm mới, token cũ bị thu hồi
 * và trỏ {@code replaced_by_id} sang token mới. Nếu sau đó vẫn có ai trình lại
 * token cũ, chỉ có hai khả năng — token bị đánh cắp, hoặc client lỗi. Cả hai đều
 * nguy hiểm, nên hệ thống cắt sạch mọi phiên của người dùng đó.
 */
@Service
class RefreshTokenService {

	private static final Logger log = LoggerFactory.getLogger(RefreshTokenService.class);

	/** 256 bit ngẫu nhiên — đủ để không thể dò trúng. */
	private static final int TOKEN_BYTES = 32;

	private final RefreshTokenRepository repository;
	private final RefreshTokenRevoker revoker;
	private final AuthProperties properties;
	private final Clock clock;
	private final SecureRandom random = new SecureRandom();

	RefreshTokenService(RefreshTokenRepository repository, RefreshTokenRevoker revoker,
			AuthProperties properties, Clock clock) {
		this.repository = repository;
		this.revoker = revoker;
		this.properties = properties;
		this.clock = clock;
	}

	/**
	 * Phát hành một refresh token mới.
	 *
	 * @param userId chủ sở hữu phiên
	 * @param device mô tả thiết bị, lấy từ User-Agent
	 * @return token gốc (chỉ xuất hiện đúng một lần, ngay tại đây)
	 */
	@Transactional
	String issue(UUID userId, String device) {
		Instant now = clock.instant();
		String rawToken = randomToken();
		repository.save(new RefreshToken(userId, sha256(rawToken), device, now,
				now.plus(properties.refreshTokenTtl())));
		return rawToken;
	}

	/**
	 * Đổi refresh token cũ lấy token mới (rotation).
	 *
	 * @param rawToken token client gửi lên
	 * @param device   mô tả thiết bị hiện tại
	 * @return cặp (chủ sở hữu, token mới)
	 * @throws ApiException 401 nếu token sai, hết hạn hoặc đã bị thu hồi
	 */
	@Transactional
	RotatedToken rotate(String rawToken, String device) {
		Instant now = clock.instant();
		RefreshToken current = repository.findByTokenHash(sha256(rawToken))
				.orElseThrow(RefreshTokenService::invalidToken);

		if (current.isRevoked()) {
			// Token đã xoay vòng mà vẫn bị trình lại: coi như đã lọt ra ngoài.
			// Phải thu hồi qua giao dịch riêng, vì ngoại lệ ném ngay bên dưới sẽ
			// cuốn ngược giao dịch hiện tại — xem RefreshTokenRevoker.
			int cut = revoker.revokeAllActiveNow(current.getUserId(), now);
			log.warn("Phát hiện tái sử dụng refresh token của người dùng {}; đã thu hồi {} phiên.",
					current.getUserId(), cut);
			throw invalidToken();
		}
		if (current.isExpiredAt(now)) {
			throw invalidToken();
		}

		String nextRaw = randomToken();
		RefreshToken next = repository.save(new RefreshToken(current.getUserId(), sha256(nextRaw),
				device, now, now.plus(properties.refreshTokenTtl())));
		current.replacedBy(next, now);

		return new RotatedToken(current.getUserId(), nextRaw);
	}

	/**
	 * Thu hồi một phiên (đăng xuất). Token sai hoặc đã thu hồi thì im lặng bỏ
	 * qua — đăng xuất không nên báo lỗi cho người dùng.
	 *
	 * @param rawToken token cần thu hồi
	 * @return chủ sở hữu phiên vừa thu hồi, nếu có
	 */
	@Transactional
	Optional<UUID> revoke(String rawToken) {
		return repository.findByTokenHash(sha256(rawToken)).map(token -> {
			token.revokeAt(clock.instant());
			return token.getUserId();
		});
	}

	/**
	 * Đăng xuất khỏi mọi thiết bị.
	 *
	 * @param userId người dùng cần cắt toàn bộ phiên
	 * @return số phiên vừa bị thu hồi
	 */
	@Transactional
	int revokeAll(UUID userId) {
		return repository.revokeAllActive(userId, clock.instant());
	}

	private String randomToken() {
		byte[] bytes = new byte[TOKEN_BYTES];
		random.nextBytes(bytes);
		return Base64.getUrlEncoder().withoutPadding().encodeToString(bytes);
	}

	private static String sha256(String value) {
		try {
			MessageDigest digest = MessageDigest.getInstance("SHA-256");
			return HexFormat.of()
					.formatHex(digest.digest(value.getBytes(StandardCharsets.UTF_8)));
		}
		catch (NoSuchAlgorithmException exception) {
			throw new IllegalStateException("JVM không hỗ trợ SHA-256", exception);
		}
	}

	private static ApiException invalidToken() {
		return new ApiException(ApiErrorType.INVALID_REFRESH_TOKEN, HttpStatus.UNAUTHORIZED,
				"Phiên đăng nhập đã hết hiệu lực. Vui lòng đăng nhập lại.");
	}

	/**
	 * @param userId   chủ sở hữu phiên
	 * @param rawToken refresh token mới phát hành
	 */
	record RotatedToken(UUID userId, String rawToken) {
	}
}
