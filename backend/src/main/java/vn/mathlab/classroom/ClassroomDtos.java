package vn.mathlab.classroom;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import java.util.UUID;

final class ClassroomDtos {

	private ClassroomDtos() {
	}

	record CreateRequest(
			@NotBlank(message = "Vui lòng nhập tên lớp.")
			@Size(max = 100, message = "Tên lớp tối đa 100 ký tự.") String name,
			@Min(value = 6, message = "Khối lớp từ 6 đến 9.")
			@Max(value = 9, message = "Khối lớp từ 6 đến 9.") int grade) {
	}

	record JoinRequest(@NotBlank(message = "Vui lòng nhập mã lớp.") String joinCode) {
	}

	/** Học sinh không nhận được {@code joinCode} và {@code studentCount}. */
	record Summary(UUID id, String name, int grade, String joinCode, Integer studentCount) {
	}

	record Student(UUID id, String fullName) {
	}
}
