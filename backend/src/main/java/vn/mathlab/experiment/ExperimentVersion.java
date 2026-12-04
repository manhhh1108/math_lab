package vn.mathlab.experiment;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.time.Instant;
import java.util.UUID;
import org.hibernate.annotations.Immutable;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;
import tools.jackson.databind.JsonNode;

/** Bản chụp nội dung bài: chỉ thêm mới, không bao giờ sửa (ADR-0004 §2.1). */
@Entity
@Immutable
@Table(name = "experiment_versions")
class ExperimentVersion {

	@Id
	@GeneratedValue(strategy = GenerationType.UUID)
	private UUID id;

	@Column(name = "experiment_id", nullable = false)
	private UUID experimentId;

	@Column(name = "version_number", nullable = false)
	private int versionNumber;

	@JdbcTypeCode(SqlTypes.JSON)
	@Column(nullable = false)
	private JsonNode spec;

	@Column(name = "schema_version", nullable = false)
	private short schemaVersion;

	@Column(name = "change_note", length = 500)
	private String changeNote;

	@Column(name = "created_by", nullable = false)
	private UUID createdBy;

	@Column(name = "created_at", nullable = false)
	private Instant createdAt;

	protected ExperimentVersion() {
		// Bắt buộc cho Hibernate.
	}

	ExperimentVersion(UUID experimentId, int versionNumber, JsonNode spec, String changeNote,
			UUID createdBy) {
		this.experimentId = experimentId;
		this.versionNumber = versionNumber;
		this.spec = spec;
		this.schemaVersion = (short) spec.path("schemaVersion").asInt(1);
		this.changeNote = changeNote;
		this.createdBy = createdBy;
		this.createdAt = Instant.now();
	}

	UUID getId() {
		return id;
	}

	int getVersionNumber() {
		return versionNumber;
	}

	JsonNode getSpec() {
		return spec;
	}
}
