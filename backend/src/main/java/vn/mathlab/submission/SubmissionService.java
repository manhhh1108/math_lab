package vn.mathlab.submission;

import java.math.BigDecimal;
import java.time.Clock;
import java.time.Instant;
import java.util.List;
import java.util.UUID;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.core.io.ResourceLoader;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import tools.jackson.databind.JsonNode;
import vn.mathlab.assignment.AssignmentAccess;
import vn.mathlab.assignment.AssignmentAccess.OpenAssignment;
import vn.mathlab.common.ApiErrorType;
import vn.mathlab.common.ApiException;
import vn.mathlab.common.ContractSchema;
import vn.mathlab.common.CurrentUser;
import vn.mathlab.common.FieldError;
import vn.mathlab.experiment.ExperimentCatalog;
import vn.mathlab.submission.SubmissionDtos.Result;

@Service
class SubmissionService {

	private final SubmissionRepository submissions;
	private final AssignmentAccess assignments;
	private final ExperimentCatalog experiments;
	private final CurrentUser currentUser;
	private final Clock clock;
	private final ContractSchema payloadSchema;
	private final ApplicationEventPublisher events;

	SubmissionService(SubmissionRepository submissions, AssignmentAccess assignments,
			ExperimentCatalog experiments, CurrentUser currentUser, Clock clock,
			ApplicationEventPublisher events, ResourceLoader resourceLoader,
			@Value("${mathlab.contracts.location}") String contractsLocation) {
		this.events = events;
		this.submissions = submissions;
		this.assignments = assignments;
		this.experiments = experiments;
		this.currentUser = currentUser;
		this.clock = clock;
		this.payloadSchema =
				new ContractSchema(resourceLoader, contractsLocation + "answer-payload.schema.json");
	}

	/**
	 * Kiểm tra, chấm và lưu trong <strong>một</strong> giao dịch: hoặc học sinh có bài
	 * nộp kèm điểm, hoặc không có gì được ghi.
	 */
	@Transactional
	Result submit(UUID assignmentId, JsonNode payload) {
		OpenAssignment assignment = assignments.forStudent(assignmentId);
		Instant now = clock.instant();
		if (assignment.dueAt() != null && now.isAfter(assignment.dueAt())) {
			throw conflict("Bài này đã hết hạn nộp.");
		}
		requireValid(payload);
		GradingResult result = AutoGrader
				.grade(experiments.specWithAnswers(assignment.experimentVersionId()), payload);
		UUID studentId = currentUser.requireId();
		try {
			Submission saved = submissions.saveAndFlush(
					new Submission(assignmentId, studentId, payload, result, now));
			// Phát sau khi đã lưu thành công. Bên nhận dùng
			// @ApplicationModuleListener nên chỉ chạy khi giao dịch đã commit:
			// không bao giờ báo "có bài mới" cho một bài bị cuốn ngược.
			events.publishEvent(new SubmissionCreatedEvent(assignmentId, studentId,
					result.predictionCorrect(), now));
			return Result.of(saved);
		}
		catch (DataIntegrityViolationException exception) {
			// Ràng buộc UNIQUE (bài, học sinh) chặn cả khi bấm nộp hai lần cùng lúc. Kiểm
			// tra bằng SELECT trước thì hai yêu cầu song song vẫn lọt qua được.
			throw conflict("Em đã nộp bài này rồi.");
		}
	}

	@Transactional(readOnly = true)
	List<Result> mine() {
		return submissions.findByStudentId(currentUser.requireId()).stream().map(Result::of).toList();
	}

	@Transactional(readOnly = true)
	List<Result> forAssignment(UUID assignmentId) {
		return submissions.findByAssignmentId(assignmentId).stream().map(Result::of).toList();
	}

	@Transactional
	Result score(UUID id, BigDecimal score) {
		Submission found = submissions.findById(id).orElseThrow();
		// Không cần gọi save(): Hibernate tự thấy entity đã đổi và ghi lúc commit.
		found.gradeByTeacher(score, clock.instant());
		return Result.of(found);
	}

	private void requireValid(JsonNode payload) {
		List<FieldError> errors = payloadSchema.validate(payload).stream()
				.map(ContractSchema::toFieldError).distinct().toList();
		if (!errors.isEmpty()) {
			throw new ApiException(ApiErrorType.VALIDATION_FAILED, HttpStatus.BAD_REQUEST,
					"Bài làm gửi lên không đúng cấu trúc.", errors);
		}
	}

	private static ApiException conflict(String detail) {
		return new ApiException(ApiErrorType.CONFLICT, HttpStatus.CONFLICT, detail);
	}
}
