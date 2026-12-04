package vn.mathlab.submission;

import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotNull;
import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;
import java.util.UUID;
import tools.jackson.databind.JsonNode;
import vn.mathlab.submission.GradingResult.GradedAnswer;

final class SubmissionDtos {

	private SubmissionDtos() {
	}

	record SubmitRequest(
			@NotNull(message = "Thiếu bài được giao.") UUID assignmentId,
			@NotNull(message = "Thiếu bài làm.") JsonNode payload) {
	}

	record ScoreRequest(
			@NotNull(message = "Vui lòng nhập điểm.")
			@DecimalMin(value = "0", message = "Điểm từ 0 đến 10.")
			@DecimalMax(value = "10", message = "Điểm từ 0 đến 10.") BigDecimal score) {
	}

	/** @param experiment dấu vết thử nghiệm, gồm nhật ký các lần thử học sinh đã ghi */
	record Result(UUID id, UUID assignmentId, UUID studentId, BigDecimal score,
			Boolean predictionCorrect, Submission.Status status, Instant submittedAt,
			List<GradedAnswer> answers, String predictionReason, JsonNode experiment) {

		static Result of(Submission s) {
			return new Result(s.getId(), s.getAssignmentId(), s.getStudentId(), s.getScore(),
					s.getPredictionCorrect(), s.getStatus(), s.getSubmittedAt(), s.getAnswers(),
					s.getPayload().at("/predict/reason").asString(null), s.getPayload().path("experiment"));
		}
	}
}
