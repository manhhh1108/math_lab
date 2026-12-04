package vn.mathlab.submission;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;
import java.util.UUID;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;
import tools.jackson.databind.JsonNode;
import vn.mathlab.submission.GradingResult.GradedAnswer;

@Entity
@Table(name = "submissions")
class Submission {

	/** {@code SUBMITTED}: còn câu tự luận chờ giáo viên. {@code GRADED}: đã có điểm cuối. */
	enum Status {
		SUBMITTED, GRADED
	}

	@Id
	@GeneratedValue(strategy = GenerationType.UUID)
	private UUID id;

	@Column(name = "assignment_id", nullable = false)
	private UUID assignmentId;

	@Column(name = "student_id", nullable = false)
	private UUID studentId;

	/** Giữ nguyên bài làm gốc để chấm lại hoặc phân tích sau này. */
	@JdbcTypeCode(SqlTypes.JSON)
	@Column(nullable = false)
	private JsonNode payload;

	@JdbcTypeCode(SqlTypes.JSON)
	@Column(name = "grading_result")
	private List<GradedAnswer> answers;

	@Column(precision = 5, scale = 2)
	private BigDecimal score;

	@Column(name = "prediction_correct")
	private Boolean predictionCorrect;

	@Enumerated(EnumType.STRING)
	@Column(nullable = false, length = 16)
	private Status status;

	@Column(name = "submitted_at", nullable = false)
	private Instant submittedAt;

	@Column(name = "graded_at")
	private Instant gradedAt;

	protected Submission() {
		// Bắt buộc cho Hibernate.
	}

	Submission(UUID assignmentId, UUID studentId, JsonNode payload, GradingResult result, Instant now) {
		this.assignmentId = assignmentId;
		this.studentId = studentId;
		this.payload = payload;
		this.answers = result.answers();
		this.score = result.score();
		this.predictionCorrect = result.predictionCorrect();
		this.status = result.needsTeacher() ? Status.SUBMITTED : Status.GRADED;
		this.submittedAt = now;
		this.gradedAt = result.needsTeacher() ? null : now;
	}

	void gradeByTeacher(BigDecimal score, Instant now) {
		this.score = score;
		this.status = Status.GRADED;
		this.gradedAt = now;
	}

	JsonNode getPayload() {
		return payload;
	}

	UUID getId() {
		return id;
	}

	UUID getAssignmentId() {
		return assignmentId;
	}

	UUID getStudentId() {
		return studentId;
	}

	List<GradedAnswer> getAnswers() {
		return answers;
	}

	BigDecimal getScore() {
		return score;
	}

	Boolean getPredictionCorrect() {
		return predictionCorrect;
	}

	Status getStatus() {
		return status;
	}

	Instant getSubmittedAt() {
		return submittedAt;
	}
}
