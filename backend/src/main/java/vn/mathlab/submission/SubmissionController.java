package vn.mathlab.submission;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import java.util.List;
import java.util.UUID;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import vn.mathlab.submission.SubmissionDtos.Result;
import vn.mathlab.submission.SubmissionDtos.ScoreRequest;
import vn.mathlab.submission.SubmissionDtos.SubmitRequest;

@RestController
@RequestMapping("/api/submissions")
@Tag(name = "Nộp bài và chấm điểm")
class SubmissionController {

	private final SubmissionService service;

	SubmissionController(SubmissionService service) {
		this.service = service;
	}

	@PostMapping
	@ResponseStatus(HttpStatus.CREATED)
	@PreAuthorize("hasRole('STUDENT')")
	@Operation(summary = "Nộp bài, trả về kết quả chấm tự động")
	Result submit(@Valid @RequestBody SubmitRequest request) {
		return service.submit(request.assignmentId(), request.payload());
	}

	@GetMapping("/mine")
	@Operation(summary = "Các bài tôi đã nộp")
	List<Result> mine() {
		return service.mine();
	}

	@GetMapping
	@PreAuthorize("@assignmentAccess.canManage(#assignmentId)")
	@Operation(summary = "Bài nộp của cả lớp cho một bài được giao")
	List<Result> forAssignment(@RequestParam UUID assignmentId) {
		return service.forAssignment(assignmentId);
	}

	@PutMapping("/{id}/score")
	@PreAuthorize("@submissionSecurity.canGrade(#id)")
	@Operation(summary = "Giáo viên chấm hoặc sửa điểm")
	Result score(@PathVariable UUID id, @Valid @RequestBody ScoreRequest request) {
		return service.score(id, request.score());
	}
}
