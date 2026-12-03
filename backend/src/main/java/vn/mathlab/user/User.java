package vn.mathlab.user;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.Id;
import jakarta.persistence.PrePersist;
import jakarta.persistence.PreUpdate;
import jakarta.persistence.Table;
import java.time.Instant;
import java.util.UUID;

/**
 * Bản ghi người dùng, ánh xạ bảng {@code users} của Flyway V1.
 *
 * <p>Để nguyên mức truy cập <em>package-private</em> theo kỷ luật của
 * ADR-0003 §2.2: Entity JPA không được rò rỉ sang module khác, dữ liệu ra ngoài
 * phải đi qua {@link UserAccount}.
 */
@Entity
@Table(name = "users")
class User {

	@Id
	private UUID id;

	@Column(nullable = false, unique = true)
	private String email;

	@Column(name = "password_hash", nullable = false)
	private String passwordHash;

	@Column(name = "full_name", nullable = false)
	private String fullName;

	@Enumerated(EnumType.STRING)
	@Column(nullable = false, length = 16)
	private UserRole role;

	@Column(nullable = false)
	private boolean active;

	@Column(name = "created_at", nullable = false, updatable = false)
	private Instant createdAt;

	@Column(name = "updated_at", nullable = false)
	private Instant updatedAt;

	protected User() {
		// Bắt buộc cho Hibernate.
	}

	User(String email, String passwordHash, String fullName, UserRole role) {
		this.id = UUID.randomUUID();
		this.email = email;
		this.passwordHash = passwordHash;
		this.fullName = fullName;
		this.role = role;
		this.active = true;
	}

	@PrePersist
	void onCreate() {
		Instant now = Instant.now();
		this.createdAt = now;
		this.updatedAt = now;
	}

	@PreUpdate
	void onUpdate() {
		this.updatedAt = Instant.now();
	}

	UserAccount toAccount() {
		return new UserAccount(id, email, fullName, role, active);
	}

	UUID getId() {
		return id;
	}

	String getPasswordHash() {
		return passwordHash;
	}

	boolean isActive() {
		return active;
	}
}
