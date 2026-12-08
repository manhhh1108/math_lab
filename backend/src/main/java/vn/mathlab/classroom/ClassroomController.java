package vn.mathlab.classroom;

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
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import vn.mathlab.classroom.ClassroomDtos.CreateRequest;
import vn.mathlab.classroom.ClassroomDtos.CreateStudentsRequest;
import vn.mathlab.classroom.ClassroomDtos.CreatedStudent;
import vn.mathlab.classroom.ClassroomDtos.NewPassword;
import vn.mathlab.classroom.ClassroomDtos.JoinRequest;
import vn.mathlab.classroom.ClassroomDtos.Student;
import vn.mathlab.classroom.ClassroomDtos.Summary;

@RestController
@RequestMapping("/api/classrooms")
@Tag(name = "Lớp học")
class ClassroomController {

	private final ClassroomService service;

	ClassroomController(ClassroomService service) {
		this.service = service;
	}

	@GetMapping
	@Operation(summary = "Lớp tôi dạy (giáo viên) hoặc lớp tôi học (học sinh)")
	List<Summary> mine() {
		return service.mine();
	}

	@PostMapping
	@ResponseStatus(HttpStatus.CREATED)
	@PreAuthorize("hasAnyRole('TEACHER', 'ADMIN')")
	@Operation(summary = "Tạo lớp, trả về mã để học sinh vào lớp")
	Summary create(@Valid @RequestBody CreateRequest request) {
		return service.create(request);
	}

	@PostMapping("/join")
	@PreAuthorize("hasRole('STUDENT')")
	@Operation(summary = "Vào lớp bằng mã")
	Summary join(@Valid @RequestBody JoinRequest request) {
		return service.join(request.joinCode());
	}

	@GetMapping("/{id}/students")
	@PreAuthorize("@classroomAccess.canManage(#id)")
	@Operation(summary = "Danh sách học sinh, xếp theo tên")
	List<Student> students(@PathVariable UUID id) {
		return service.students(id);
	}

	@PostMapping("/{id}/students")
	@ResponseStatus(HttpStatus.CREATED)
	@PreAuthorize("@classroomAccess.canManage(#id)")
	@Operation(summary = "Tạo tài khoản (không cần email) cho học sinh và xếp vào lớp",
			description = "Mật khẩu gốc chỉ trả về đúng một lần để giáo viên in phiếu.")
	List<CreatedStudent> createStudents(@PathVariable UUID id,
			@Valid @RequestBody CreateStudentsRequest request) {
		return service.createStudents(id, request.names());
	}

	@PostMapping("/{id}/students/{studentId}/password")
	@PreAuthorize("@classroomAccess.canManage(#id)")
	@Operation(summary = "Cấp lại mật khẩu cho học sinh quên mật khẩu",
			description = "Chỉ với tài khoản do chính giáo viên này tạo. Học sinh bị đăng xuất khỏi mọi máy.")
	NewPassword resetPassword(@PathVariable UUID id, @PathVariable UUID studentId) {
		return new NewPassword(service.resetPassword(id, studentId));
	}
}
