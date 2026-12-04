package vn.mathlab.assignment;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.time.Instant;
import java.util.UUID;

/** Trỏ vào một <strong>phiên bản</strong> bất biến, nên sửa bài gốc không đổi đề của lớp. */
@Entity
@Table(name = "assignments")
class Assignment {

	@Id
	@GeneratedValue(strategy = GenerationType.UUID)
	private UUID id;

	@Column(name = "classroom_id", nullable = false)
	private UUID classroomId;

	@Column(name = "experiment_version_id", nullable = false)
	private UUID experimentVersionId;

	@Column(nullable = false)
	private String title;

	@Column(name = "due_at")
	private Instant dueAt;

	@Column(name = "created_by", nullable = false)
	private UUID createdBy;

	@Column(name = "created_at", nullable = false)
	private Instant createdAt;

	@Column(name = "updated_at", nullable = false)
	private Instant updatedAt;

	protected Assignment() {
		// Bắt buộc cho Hibernate.
	}

	Assignment(UUID classroomId, UUID experimentVersionId, String title, Instant dueAt, UUID createdBy,
			Instant now) {
		this.classroomId = classroomId;
		this.experimentVersionId = experimentVersionId;
		this.title = title;
		this.dueAt = dueAt;
		this.createdBy = createdBy;
		this.createdAt = now;
		this.updatedAt = now;
	}

	UUID getId() {
		return id;
	}

	UUID getClassroomId() {
		return classroomId;
	}

	UUID getExperimentVersionId() {
		return experimentVersionId;
	}

	String getTitle() {
		return title;
	}

	Instant getDueAt() {
		return dueAt;
	}
}
