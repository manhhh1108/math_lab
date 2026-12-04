package vn.mathlab.experiment;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.time.Instant;
import java.util.UUID;

/** Đường dẫn chia sẻ: ai có {@code token} thì mở được bài, kể cả bài riêng tư. */
@Entity
@Table(name = "share_links")
class ShareLink {

	@Id
	@GeneratedValue(strategy = GenerationType.UUID)
	private UUID id;

	@Column(name = "experiment_id", nullable = false)
	private UUID experimentId;

	@Column(nullable = false, length = 64)
	private String token;

	@Column(name = "created_by", nullable = false)
	private UUID createdBy;

	@Column(name = "expires_at")
	private Instant expiresAt;

	@Column(nullable = false)
	private boolean revoked;

	@Column(name = "created_at", nullable = false)
	private Instant createdAt;

	protected ShareLink() {
		// Bắt buộc cho Hibernate.
	}

	ShareLink(UUID experimentId, String token, UUID createdBy, Instant createdAt, Instant expiresAt) {
		this.experimentId = experimentId;
		this.token = token;
		this.createdBy = createdBy;
		this.createdAt = createdAt;
		this.expiresAt = expiresAt;
	}

	UUID getExperimentId() {
		return experimentId;
	}
}
