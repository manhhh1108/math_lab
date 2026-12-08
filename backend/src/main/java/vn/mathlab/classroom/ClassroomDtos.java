package vn.mathlab.classroom;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import jakarta.validation.constraints.NotNull;
import java.util.List;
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

	/** @param username tên đăng nhập nếu tài khoản do giáo viên tạo; trống nếu em tự đăng ký */
	record Student(UUID id, String fullName, String username) {
	}

	/** Danh sách họ tên, mỗi phần tử một em; dòng trống được bỏ qua. */
	record CreateStudentsRequest(
			@NotNull(message = "Vui lòng nhập danh sách học sinh.")
			@Size(max = 200, message = "Danh sách quá dài.")
			List<@Size(max = 255, message = "Họ tên tối đa 255 ký tự.") String> names) {
	}

	/** Mật khẩu gốc chỉ trả về đúng lần này để in phiếu. */
	record CreatedStudent(UUID id, String fullName, String username, String password) {
	}

	record NewPassword(String password) {
	}
}
