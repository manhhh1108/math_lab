package vn.mathlab.experiment;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import jakarta.persistence.Version;
import java.time.Instant;
import java.util.UUID;
import tools.jackson.databind.JsonNode;

/**
 * Thông tin khả biến của một bài. Nội dung nằm ở {@link ExperimentVersion} bất
 * biến; tiêu đề, khối lớp, engine được chép ra đây để lọc mà không phải bóc JSONB.
 */
@Entity
@Table(name = "experiments")
class Experiment {

	@Id
	@GeneratedValue(strategy = GenerationType.UUID)
	private UUID id;

	@Column(name = "owner_id", nullable = false, updatable = false)
	private UUID ownerId;

	@Column(nullable = false)
	private String title;

	@Column
	private String description;

	@Column(nullable = false)
	private short grade;

	@Column(name = "curriculum_ref")
	private String curriculumRef;

	@Column(nullable = false, length = 32)
	private String engine;

	@Enumerated(EnumType.STRING)
	@Column(nullable = false, length = 16)
	private Visibility visibility;

	@Column(name = "current_version_id")
	private UUID currentVersionId;

	@Column(name = "forked_from_id", updatable = false)
	private UUID forkedFromId;

	/** Hibernate thêm {@code WHERE version = ?} vào mọi lệnh UPDATE nhờ cột này. */
	@Version
	private Long version;

	@Column(name = "created_at", nullable = false, updatable = false)
	private Instant createdAt;

	@Column(name = "updated_at", nullable = false)
	private Instant updatedAt;

	protected Experiment() {
		// Bắt buộc cho Hibernate.
	}

	Experiment(UUID ownerId, JsonNode spec, Visibility visibility, UUID forkedFromId) {
		this.ownerId = ownerId;
		this.visibility = visibility;
		this.forkedFromId = forkedFromId;
		this.createdAt = Instant.now();
		describe(spec);
	}

	/** Chép thông tin tìm kiếm từ nội dung bài; luôn làm bản ghi thay đổi. */
	void describe(JsonNode spec) {
		this.title = spec.path("title").asString();
		this.description = spec.path("description").asString(null);
		this.grade = (short) spec.path("grade").asInt();
		this.curriculumRef = spec.path("curriculumRef").asString(null);
		this.engine = spec.path("scene").path("engine").asString();
		this.updatedAt = Instant.now();
	}

	void setVisibility(Visibility visibility) {
		this.visibility = visibility;
	}

	void setCurrentVersionId(UUID currentVersionId) {
		this.currentVersionId = currentVersionId;
	}

	UUID getId() {
		return id;
	}

	UUID getOwnerId() {
		return ownerId;
	}

	String getTitle() {
		return title;
	}

	String getDescription() {
		return description;
	}

	int getGrade() {
		return grade;
	}

	String getCurriculumRef() {
		return curriculumRef;
	}

	String getEngine() {
		return engine;
	}

	Visibility getVisibility() {
		return visibility;
	}

	UUID getCurrentVersionId() {
		return currentVersionId;
	}

	UUID getForkedFromId() {
		return forkedFromId;
	}

	long getVersion() {
		return version;
	}

	Instant getUpdatedAt() {
		return updatedAt;
	}
}
