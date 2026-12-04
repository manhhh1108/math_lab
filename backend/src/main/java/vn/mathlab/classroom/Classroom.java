package vn.mathlab.classroom;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "classrooms")
class Classroom {

	@Id
	@GeneratedValue(strategy = GenerationType.UUID)
	private UUID id;

	@Column(name = "teacher_id", nullable = false, updatable = false)
	private UUID teacherId;

	@Column(nullable = false)
	private String name;

	@Column(nullable = false)
	private short grade;

	@Column(name = "join_code", nullable = false, length = 8)
	private String joinCode;

	@Column(name = "created_at", nullable = false, updatable = false)
	private Instant createdAt;

	@Column(name = "updated_at", nullable = false)
	private Instant updatedAt;

	protected Classroom() {
		// Bắt buộc cho Hibernate.
	}

	Classroom(UUID teacherId, String name, int grade, String joinCode, Instant now) {
		this.teacherId = teacherId;
		this.name = name;
		this.grade = (short) grade;
		this.joinCode = joinCode;
		this.createdAt = now;
		this.updatedAt = now;
	}

	UUID getId() {
		return id;
	}

	String getName() {
		return name;
	}

	int getGrade() {
		return grade;
	}

	String getJoinCode() {
		return joinCode;
	}
}
