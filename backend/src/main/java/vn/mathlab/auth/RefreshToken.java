package vn.mathlab.auth;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.time.Instant;
import java.util.UUID;

/**
 * Một refresh token đã phát hành, ánh xạ bảng {@code refresh_tokens} (Flyway V2).
 *
 * <p>Khoá ngoại tới người dùng lưu bằng {@code UUID} thuần chứ không dùng
 * {@code @ManyToOne}: ADR-0003 §3 cấm ánh xạ quan hệ JPA xuyên ranh giới module.
 */
@Entity
@Table(name = "refresh_tokens")
class RefreshToken {

	@Id
	private UUID id;

	@Column(name = "user_id", nullable = false)
	private UUID userId;

	/** SHA-256 dạng hex của token gốc — token gốc không bao giờ được lưu. */
	@Column(name = "token_hash", nullable = false, length = 64)
	private String tokenHash;

	@Column
	private String device;

	@Column(name = "issued_at", nullable = false)
	private Instant issuedAt;

	@Column(name = "expires_at", nullable = false)
	private Instant expiresAt;

	@Column(name = "revoked_at")
	private Instant revokedAt;

	@Column(name = "replaced_by_id")
	private UUID replacedById;

	protected RefreshToken() {
		// Bắt buộc cho Hibernate.
	}

	RefreshToken(UUID userId, String tokenHash, String device, Instant issuedAt,
			Instant expiresAt) {
		this.id = UUID.randomUUID();
		this.userId = userId;
		this.tokenHash = tokenHash;
		this.device = device;
		this.issuedAt = issuedAt;
		this.expiresAt = expiresAt;
	}

	UUID getId() {
		return id;
	}

	UUID getUserId() {
		return userId;
	}

	Instant getExpiresAt() {
		return expiresAt;
	}

	boolean isRevoked() {
		return revokedAt != null;
	}

	boolean isExpiredAt(Instant moment) {
		return !expiresAt.isAfter(moment);
	}

	/** Còn dùng được: chưa thu hồi và chưa hết hạn. */
	boolean isUsableAt(Instant moment) {
		return !isRevoked() && !isExpiredAt(moment);
	}

	void revokeAt(Instant moment) {
		if (this.revokedAt == null) {
			this.revokedAt = moment;
		}
	}

	/** Đánh dấu token này đã bị thay thế trong một lần xoay vòng. */
	void replacedBy(RefreshToken successor, Instant moment) {
		revokeAt(moment);
		this.replacedById = successor.getId();
	}
}
