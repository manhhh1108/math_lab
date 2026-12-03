package vn.mathlab.auth;

import java.time.Instant;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

/** Kho dữ liệu nội bộ của module {@code auth}. */
interface RefreshTokenRepository extends JpaRepository<RefreshToken, UUID> {

	Optional<RefreshToken> findByTokenHash(String tokenHash);

	List<RefreshToken> findByUserIdAndRevokedAtIsNull(UUID userId);

	/**
	 * Thu hồi hàng loạt bằng một câu lệnh UPDATE thay vì nạp từng bản ghi lên
	 * rồi sửa — quan trọng khi phải cắt sạch mọi phiên của một người dùng ngay
	 * lúc phát hiện token bị đánh cắp.
	 *
	 * @param userId   người dùng cần thu hồi toàn bộ phiên
	 * @param moment   thời điểm thu hồi
	 * @return số phiên vừa bị thu hồi
	 */
	@Modifying
	@Query("""
			UPDATE RefreshToken t
			SET t.revokedAt = :moment
			WHERE t.userId = :userId AND t.revokedAt IS NULL
			""")
	int revokeAllActive(@Param("userId") UUID userId, @Param("moment") Instant moment);
}
