package vn.mathlab.assignment;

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
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import vn.mathlab.assignment.AssignmentDtos.CreateRequest;
import vn.mathlab.assignment.AssignmentDtos.Detail;
import vn.mathlab.assignment.AssignmentDtos.Summary;

@RestController
@RequestMapping("/api/assignments")
@Tag(name = "Giao bài")
class AssignmentController {

	private final AssignmentService service;

	AssignmentController(AssignmentService service) {
		this.service = service;
	}

	@PostMapping
	@ResponseStatus(HttpStatus.CREATED)
	@PreAuthorize("@classroomAccess.canManage(#request.classroomId())")
	@Operation(summary = "Giao phiên bản hiện tại của một bài cho lớp")
	Summary create(@Valid @RequestBody CreateRequest request) {
		return service.create(request);
	}

	@GetMapping
	@PreAuthorize("@classroomAccess.canView(#classroomId)")
	@Operation(summary = "Các bài đã giao cho một lớp, mới nhất trước")
	List<Summary> list(@RequestParam UUID classroomId) {
		return service.list(classroomId);
	}

	@GetMapping("/{id}")
	@Operation(summary = "Mở bài được giao; không kèm đáp án")
	Detail open(@PathVariable UUID id) {
		return service.open(id);
	}

	@DeleteMapping("/{id}")
	@ResponseStatus(HttpStatus.NO_CONTENT)
	@PreAuthorize("@assignmentAccess.canManage(#id)")
	@Operation(summary = "Huỷ giao bài, xoá luôn các bài đã nộp")
	void delete(@PathVariable UUID id) {
		service.delete(id);
	}
}
