package vn.mathlab.user;

/**
 * Ba vai trò của hệ thống (ADR-0004 §2.2).
 *
 * <p>Giá trị của enum trùng đúng với ràng buộc {@code ck_users_role} trong
 * Flyway V1, nên thêm vai trò mới bắt buộc phải kèm một migration.
 */
public enum UserRole {

	/** Giáo viên: tạo bài thí nghiệm, lập lớp, giao bài và chấm bài. */
	TEACHER,

	/** Học sinh: vào lớp, làm bài thí nghiệm và nộp bài. */
	STUDENT,

	/** Quản trị viên hệ thống. */
	ADMIN;

	/**
	 * Tên quyền theo quy ước của Spring Security ({@code ROLE_TEACHER}), dùng
	 * trong {@code @PreAuthorize("hasRole('TEACHER')")}.
	 *
	 * @return chuỗi quyền có tiền tố ROLE_
	 */
	public String authority() {
		return "ROLE_" + name();
	}
}
