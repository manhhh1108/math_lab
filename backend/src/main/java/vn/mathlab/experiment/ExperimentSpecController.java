package vn.mathlab.experiment;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.tags.Tag;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import tools.jackson.databind.JsonNode;

/**
 * Điểm cuối kiểm tra hợp đồng {@code ExperimentSpec}.
 *
 * <p>Trình soạn bài ở Frontend gọi API này trước khi lưu, để giáo viên thấy lỗi
 * cấu trúc ngay trên màn hình thay vì phát hiện lúc học sinh đã vào làm bài.
 * CRUD đầy đủ của module {@code experiment} được bổ sung ở GĐ3.
 */
@RestController
@RequestMapping("/api/experiments")
@Tag(name = "Bài thí nghiệm")
class ExperimentSpecController {

	private final ExperimentSpecValidator validator;

	ExperimentSpecController(ExperimentSpecValidator validator) {
		this.validator = validator;
	}

	/**
	 * @param spec nội dung {@code ExperimentSpec} cần kiểm tra
	 * @return tóm tắt bài nếu hợp lệ; ngược lại là lỗi 400 dạng ProblemDetail
	 */
	@PostMapping("/validate")
	@PreAuthorize("hasAnyRole('TEACHER', 'ADMIN')")
	@Operation(summary = "Kiểm tra một ExperimentSpec theo JSON Schema dùng chung")
	@ApiResponse(responseCode = "200", description = "Spec hợp lệ")
	@ApiResponse(responseCode = "400", description = "Spec sai cấu trúc, xem danh sách errors")
	@ApiResponse(responseCode = "403", description = "Chỉ giáo viên mới được soạn bài")
	SpecValidationResponse validate(@RequestBody JsonNode spec) {
		validator.validate(spec);
		return new SpecValidationResponse(
				spec.path("scene").path("engine").asText(),
				spec.path("title").asText(),
				spec.path("grade").asInt());
	}

	/**
	 * @param engine engine của bài, một trong năm giá trị của hợp đồng
	 * @param title  tiêu đề bài thí nghiệm
	 * @param grade  khối lớp 6–9
	 */
	record SpecValidationResponse(String engine, String title, int grade) {
	}
}
