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

	/** Trống với tài khoản do giáo viên tạo (xem Flyway V4). */
	@Column(unique = true)
	private String email;

	/** Tên đăng nhập của tài khoản do giáo viên tạo; trống nếu em tự đăng ký bằng email. */
	@Column(unique = true, length = 64)
	private String username;

	/** Giáo viên đã tạo tài khoản – người duy nhất được cấp lại mật khẩu. */
	@Column(name = "created_by")
	private UUID createdBy;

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

	/** Tài khoản học sinh do giáo viên tạo: đăng nhập bằng tên đăng nhập, không có email. */
	static User managedStudent(String username, String passwordHash, String fullName, UUID teacherId) {
		User user = new User(null, passwordHash, fullName, UserRole.STUDENT);
		user.username = username;
		user.createdBy = teacherId;
		return user;
	}

	void changePasswordHash(String passwordHash) {
		this.passwordHash = passwordHash;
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
		return new UserAccount(id, email, username, fullName, role, active);
	}

	UUID getId() {
		return id;
	}

	String getPasswordHash() {
		return passwordHash;
	}

	UUID getCreatedBy() {
		return createdBy;
	}

	boolean isActive() {
		return active;
	}
}
