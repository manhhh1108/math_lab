package vn.mathlab.auth;

import java.time.Instant;
import java.util.UUID;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;

/**
 * Thu hồi phiên trong một giao dịch <strong>độc lập</strong>.
 *
 * <p>Vì sao phải tách thành bean riêng thay vì gọi thẳng repository:
 * {@link RefreshTokenService#rotate} chạy trong một giao dịch và khi phát hiện
 * token bị tái sử dụng thì nó <em>ném ngoại lệ</em>. Ngoại lệ runtime làm Spring
 * cuốn ngược (rollback) toàn bộ giao dịch — kể cả lệnh thu hồi vừa chạy. Kết quả
 * là hệ thống "phát hiện trộm" rồi lại tự xoá bằng chứng, các phiên bị đánh cắp
 * vẫn sống nhăn.
 *
 * <p>{@code REQUIRES_NEW} mở một giao dịch mới, commit ngay, nên việc cắt phiên
 * vẫn có hiệu lực dù giao dịch bên ngoài bị cuốn ngược. Đây cũng là lý do không
 * được gộp phương thức này vào {@code RefreshTokenService}: gọi nội bộ trong
 * cùng một bean sẽ đi tắt qua proxy của Spring và mất tác dụng.
 */
@Component
class RefreshTokenRevoker {

	private final RefreshTokenRepository repository;

	RefreshTokenRevoker(RefreshTokenRepository repository) {
		this.repository = repository;
	}

	/**
	 * @param userId người dùng cần cắt sạch mọi phiên
	 * @param moment thời điểm thu hồi
	 * @return số phiên vừa bị thu hồi
	 */
	@Transactional(propagation = Propagation.REQUIRES_NEW)
	int revokeAllActiveNow(UUID userId, Instant moment) {
		return repository.revokeAllActive(userId, moment);
	}
}
