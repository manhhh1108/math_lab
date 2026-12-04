package vn.mathlab.classroom;

import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;

/**
 * Bảng {@code enrollments} chỉ là cặp (lớp, học sinh) nên không có Entity riêng;
 * các truy vấn native bên dưới đọc và ghi thẳng vào bảng.
 */
interface ClassroomRepository extends JpaRepository<Classroom, UUID> {

	boolean existsByJoinCode(String joinCode);

	boolean existsByIdAndTeacherId(UUID id, UUID teacherId);

	Optional<Classroom> findByJoinCode(String joinCode);

	/** Đếm học sinh ngay trong câu truy vấn, không hỏi lại database cho từng lớp. */
	@Query(nativeQuery = true, value = """
			SELECT c.id, c.name, c.grade, c.join_code AS "joinCode",
				(SELECT count(*) FROM enrollments e WHERE e.classroom_id = c.id) AS "studentCount"
			FROM classrooms c
			WHERE c.teacher_id = :teacherId AND NOT c.archived
			ORDER BY c.created_at DESC""")
	List<SummaryRow> findTaughtBy(UUID teacherId);

	@Query(nativeQuery = true, value = """
			SELECT c.id, c.name, c.grade
			FROM classrooms c JOIN enrollments e ON e.classroom_id = c.id
			WHERE e.student_id = :studentId AND NOT c.archived
			ORDER BY e.joined_at DESC""")
	List<SummaryRow> findJoinedBy(UUID studentId);

	/** Bấm "Vào lớp" hai lần vẫn an toàn: ràng buộc UNIQUE bỏ qua dòng trùng. */
	@Modifying
	@Query(nativeQuery = true, value = """
			INSERT INTO enrollments (classroom_id, student_id) VALUES (:classroomId, :studentId)
			ON CONFLICT (classroom_id, student_id) DO NOTHING""")
	void enroll(UUID classroomId, UUID studentId);

	@Query(nativeQuery = true, value = """
			SELECT EXISTS (SELECT 1 FROM enrollments
				WHERE classroom_id = :classroomId AND student_id = :studentId)""")
	boolean isEnrolled(UUID classroomId, UUID studentId);

	@Query(nativeQuery = true,
			value = "SELECT student_id FROM enrollments WHERE classroom_id = :classroomId")
	List<UUID> findStudentIds(UUID classroomId);

	/** Projection dạng interface; cột không có trong câu truy vấn thì là {@code null}. */
	interface SummaryRow {

		UUID getId();

		String getName();

		int getGrade();

		String getJoinCode();

		Integer getStudentCount();
	}
}
