package vn.mathlab.realtime;

import java.security.SecureRandom;
import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.util.Map;
import java.util.Optional;
import java.util.UUID;
import java.util.concurrent.ConcurrentHashMap;
import org.springframework.stereotype.Component;

/**
 * Sổ các phiên trình chiếu đang mở.
 *
 * <p><strong>Cố ý giữ trong bộ nhớ, không đẩy sang Redis.</strong> Một phiên
 * trình chiếu chỉ sống trong lúc các WebSocket còn mở; máy chủ khởi động lại là
 * mọi kết nối đứt hết và giáo viên phải mở phiên mới dù có lưu ở đâu đi nữa.
 * Đưa vào Redis chỉ thêm một phụ thuộc mà không cứu được gì.
 *
 * <p>Mã phiên tránh các ký tự dễ đọc nhầm khi giáo viên đọc to cho cả lớp
 * (0/O, 1/I/L), vì mã này được truyền miệng chứ không phải sao chép.
 */
@Component
class PresentationRegistry {

	/** Bỏ 0, O, 1, I, L để đọc to không nhầm. */
	private static final String ALPHABET = "23456789ABCDEFGHJKMNPQRSTUVWXYZ";
	private static final int CODE_LENGTH = 6;

	/** Phiên bỏ quên sẽ tự hết hạn sau một buổi học. */
	private static final Duration MAX_LIFETIME = Duration.ofHours(4);

	private final Map<String, Session> sessions = new ConcurrentHashMap<>();
	private final SecureRandom random = new SecureRandom();
	private final Clock clock;

	PresentationRegistry(Clock clock) {
		this.clock = clock;
	}

	/**
	 * @param ownerId             giáo viên mở phiên
	 * @param experimentVersionId phiên bản bài đang trình chiếu
	 * @return mã phiên để đọc cho cả lớp
	 */
	String open(UUID ownerId, UUID experimentVersionId) {
		purgeExpired();
		String code = newCode();
		sessions.put(code, new Session(ownerId, experimentVersionId, clock.instant()));
		return code;
	}

	Optional<Session> find(String code) {
		purgeExpired();
		return Optional.ofNullable(sessions.get(normalize(code)));
	}

	/** @return phiên vừa đóng, rỗng nếu mã không tồn tại */
	Optional<Session> close(String code) {
		return Optional.ofNullable(sessions.remove(normalize(code)));
	}

	/** Giáo viên đó có đúng là chủ phiên không. */
	boolean isOwner(String code, UUID userId) {
		return find(code).filter(session -> session.ownerId().equals(userId)).isPresent();
	}

	int activeCount() {
		purgeExpired();
		return sessions.size();
	}

	private String newCode() {
		// Vòng lặp phòng trùng mã; với 31^6 khả năng thì gần như không bao giờ chạy lại.
		String code;
		do {
			StringBuilder builder = new StringBuilder(CODE_LENGTH);
			for (int i = 0; i < CODE_LENGTH; i++) {
				builder.append(ALPHABET.charAt(random.nextInt(ALPHABET.length())));
			}
			code = builder.toString();
		}
		while (sessions.containsKey(code));
		return code;
	}

	private void purgeExpired() {
		Instant deadline = clock.instant().minus(MAX_LIFETIME);
		sessions.values().removeIf(session -> session.openedAt().isBefore(deadline));
	}

	private static String normalize(String code) {
		return code == null ? "" : code.trim().toUpperCase(java.util.Locale.ROOT);
	}

	/**
	 * @param ownerId             giáo viên chủ phiên
	 * @param experimentVersionId phiên bản bài đang trình chiếu
	 * @param openedAt            thời điểm mở phiên
	 */
	record Session(UUID ownerId, UUID experimentVersionId, Instant openedAt) {
	}
}
