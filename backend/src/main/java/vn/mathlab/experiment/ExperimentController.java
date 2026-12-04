package vn.mathlab.experiment;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import java.util.List;
import java.util.UUID;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import vn.mathlab.common.PageResponse;
import vn.mathlab.experiment.ExperimentDtos.CreateRequest;
import vn.mathlab.experiment.ExperimentDtos.Detail;
import vn.mathlab.experiment.ExperimentDtos.RestoreRequest;
import vn.mathlab.experiment.ExperimentDtos.Scope;
import vn.mathlab.experiment.ExperimentDtos.ShareRequest;
import vn.mathlab.experiment.ExperimentDtos.ShareResponse;
import vn.mathlab.experiment.ExperimentDtos.Summary;
import vn.mathlab.experiment.ExperimentDtos.UpdateRequest;
import vn.mathlab.experiment.ExperimentDtos.VersionSummary;

@RestController
@RequestMapping("/api")
@Tag(name = "Bài thí nghiệm")
class ExperimentController {

	private static final String CAN_AUTHOR = "hasAnyRole('TEACHER', 'ADMIN')";
	private static final String CAN_EDIT = "@experimentSecurity.canEdit(#id)";

	private final ExperimentService service;

	ExperimentController(ExperimentService service) {
		this.service = service;
	}

	@GetMapping("/experiments")
	@Operation(summary = "Tìm bài trong thư viện chung hoặc trong bài của tôi")
	PageResponse<Summary> search(@RequestParam(defaultValue = "PUBLIC") Scope scope,
			@RequestParam(required = false) Integer grade,
			@RequestParam(required = false) String engine,
			@RequestParam(required = false) String q,
			@RequestParam(defaultValue = "0") int page,
			@RequestParam(defaultValue = "20") int size) {
		return service.search(scope, grade, engine, q, page, size);
	}

	@PostMapping("/experiments")
	@ResponseStatus(HttpStatus.CREATED)
	@PreAuthorize(CAN_AUTHOR)
	@Operation(summary = "Tạo bài mới")
	Detail create(@Valid @RequestBody CreateRequest request) {
		return service.create(request);
	}

	@GetMapping("/experiments/{id}")
	@Operation(summary = "Mở một bài; học sinh không nhận được đáp án")
	Detail get(@PathVariable UUID id) {
		return service.get(id);
	}

	@PutMapping("/experiments/{id}")
	@PreAuthorize(CAN_EDIT)
	@Operation(summary = "Lưu thành phiên bản mới; 409 nếu bài đã bị sửa ở nơi khác")
	Detail update(@PathVariable UUID id, @Valid @RequestBody UpdateRequest request) {
		return service.update(id, request);
	}

	@DeleteMapping("/experiments/{id}")
	@ResponseStatus(HttpStatus.NO_CONTENT)
	@PreAuthorize(CAN_EDIT)
	@Operation(summary = "Xoá bài cùng mọi phiên bản")
	void delete(@PathVariable UUID id) {
		service.delete(id);
	}

	@PostMapping("/experiments/{id}/fork")
	@ResponseStatus(HttpStatus.CREATED)
	@PreAuthorize(CAN_AUTHOR)
	@Operation(summary = "Sao chép thành bài của tôi")
	Detail fork(@PathVariable UUID id) {
		return service.fork(id);
	}

	@GetMapping("/experiments/{id}/versions")
	@PreAuthorize(CAN_EDIT)
	@Operation(summary = "Lịch sử phiên bản, mới nhất trước")
	List<VersionSummary> history(@PathVariable UUID id) {
		return service.history(id);
	}

	@PostMapping("/experiments/{id}/versions/{number}/restore")
	@PreAuthorize(CAN_EDIT)
	@Operation(summary = "Khôi phục phiên bản cũ thành một phiên bản mới")
	Detail restore(@PathVariable UUID id, @PathVariable int number,
			@Valid @RequestBody RestoreRequest request) {
		return service.restore(id, number, request.version());
	}

	@PostMapping("/experiments/{id}/share-links")
	@ResponseStatus(HttpStatus.CREATED)
	@PreAuthorize(CAN_EDIT)
	@Operation(summary = "Tạo đường dẫn chia sẻ có thời hạn (mặc định 30 ngày)")
	ShareResponse share(@PathVariable UUID id, @Valid @RequestBody ShareRequest request) {
		return service.share(id, request.expiresInDays());
	}

	@DeleteMapping("/experiments/{id}/share-links")
	@ResponseStatus(HttpStatus.NO_CONTENT)
	@PreAuthorize(CAN_EDIT)
	@Operation(summary = "Thu hồi mọi đường dẫn chia sẻ của bài")
	void revokeShareLinks(@PathVariable UUID id) {
		service.revokeShareLinks(id);
	}

	@GetMapping("/share/{token}")
	@Operation(summary = "Mở bài qua đường dẫn chia sẻ, không cần đăng nhập")
	Detail openShared(@PathVariable String token) {
		return service.openShared(token);
	}
}
