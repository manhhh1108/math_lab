package vn.mathlab.analytics;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import java.util.List;
import java.util.UUID;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import vn.mathlab.analytics.AnalyticsDtos.Report;
import vn.mathlab.analytics.AnalyticsDtos.Summary;

@RestController
@RequestMapping("/api/analytics")
@Tag(name = "Phân tích kết quả")
class AnalyticsController {

	private final AnalyticsRepository analytics;

	AnalyticsController(AnalyticsRepository analytics) {
		this.analytics = analytics;
	}

	@GetMapping("/classrooms/{id}")
	@PreAuthorize("@classroomAccess.canManage(#id)")
	@Operation(summary = "Tóm tắt mọi bài đã giao của một lớp")
	List<Summary> classroom(@PathVariable UUID id) {
		return analytics.summarize(id);
	}

	@GetMapping("/assignments/{id}")
	@PreAuthorize("@assignmentAccess.canManage(#id)")
	@Operation(summary = "Phân bố đáp án và học sinh chưa nộp của một bài")
	Report assignment(@PathVariable UUID id) {
		return new Report(analytics.countAnswers(id), analytics.findMissingStudentIds(id));
	}
}
