package vn.mathlab.classroom;

import java.security.SecureRandom;
import java.text.Collator;
import java.time.Clock;
import java.util.Comparator;
import java.util.List;
import java.util.Locale;
import java.util.UUID;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import vn.mathlab.classroom.ClassroomDtos.CreateRequest;
import vn.mathlab.classroom.ClassroomDtos.CreatedStudent;
import vn.mathlab.classroom.ClassroomDtos.Student;
import vn.mathlab.classroom.ClassroomDtos.Summary;
import vn.mathlab.classroom.ClassroomRepository.SummaryRow;
import vn.mathlab.common.ApiErrorType;
import vn.mathlab.common.ApiException;
import vn.mathlab.common.CurrentUser;
import vn.mathlab.user.ManagedStudent;
import vn.mathlab.user.UserService;

@Service
class ClassroomService {

	/** Bỏ 0, O, 1, I, L để đọc to trong lớp không bị nhầm. */
	private static final String CODE_ALPHABET = "23456789ABCDEFGHJKMNPQRSTUVWXYZ";
	private static final int CODE_LENGTH = 6;
	/** Một lớp THCS thường dưới 50 em; giới hạn để một lần bấm không tạo hàng nghìn tài khoản. */
	static final int MAX_NEW_STUDENTS = 60;

	private final ClassroomRepository classrooms;
	private final UserService users;
	private final CurrentUser currentUser;
	private final Clock clock;
	private final SecureRandom random = new SecureRandom();

	ClassroomService(ClassroomRepository classrooms, UserService users, CurrentUser currentUser,
			Clock clock) {
		this.classrooms = classrooms;
		this.users = users;
		this.currentUser = currentUser;
		this.clock = clock;
	}

	@Transactional
	Summary create(CreateRequest request) {
		Classroom created = classrooms.save(new Classroom(currentUser.requireId(),
				request.name().strip(), request.grade(), newJoinCode(), clock.instant()));
		return new Summary(created.getId(), created.getName(), created.getGrade(),
				created.getJoinCode(), 0);
	}

	@Transactional
	Summary join(String joinCode) {
		Classroom found = classrooms.findByJoinCode(joinCode.strip().toUpperCase(Locale.ROOT))
				.orElseThrow(() -> ApiException.notFound("Không có lớp nào dùng mã này."));
		classrooms.enroll(found.getId(), currentUser.requireId());
		return new Summary(found.getId(), found.getName(), found.getGrade(), null, null);
	}

	@Transactional(readOnly = true)
	List<Summary> mine() {
		UUID userId = currentUser.requireId();
		List<SummaryRow> rows = currentUser.hasAnyRole("STUDENT") ? classrooms.findJoinedBy(userId)
				: classrooms.findTaughtBy(userId);
		return rows.stream().map(row -> new Summary(row.getId(), row.getName(), row.getGrade(),
				row.getJoinCode(), row.getStudentCount())).toList();
	}

	@Transactional(readOnly = true)
	List<Student> students(UUID classroomId) {
		Collator vietnamese = Collator.getInstance(Locale.of("vi", "VN"));
		return users.findAllById(classrooms.findStudentIds(classroomId)).stream()
				.map(user -> new Student(user.id(), user.fullName(), user.username()))
				// Sổ điểm Việt Nam xếp theo tên gọi (từ cuối cùng) rồi mới tới họ.
				.sorted(Comparator.comparing((Student student) -> givenName(student.fullName()), vietnamese)
						.thenComparing(Student::fullName, vietnamese))
				.toList();
	}

	/**
	 * Tạo tài khoản cho cả lớp từ danh sách họ tên và xếp luôn vào lớp.
	 *
	 * <p>Một giao dịch cho cả danh sách: lỗi giữa chừng thì không em nào được tạo, giáo viên
	 * không phải dò xem em nào đã có tài khoản.
	 */
	@Transactional
	List<CreatedStudent> createStudents(UUID classroomId, List<String> names) {
		List<String> cleaned = names.stream().filter(name -> name != null && !name.isBlank())
				.map(String::strip).toList();
		if (cleaned.isEmpty() || cleaned.size() > MAX_NEW_STUDENTS) {
			throw new ApiException(ApiErrorType.VALIDATION_FAILED, HttpStatus.BAD_REQUEST,
					"Hãy nhập từ 1 đến " + MAX_NEW_STUDENTS + " họ tên, mỗi dòng một em.");
		}
		Classroom classroom = classrooms.findById(classroomId)
				.orElseThrow(() -> ApiException.notFound("Không tìm thấy lớp."));
		UUID teacherId = currentUser.requireId();
		String suffix = Usernames.suffix(classroom.getJoinCode());
		return cleaned.stream().map(fullName -> {
			ManagedStudent created = users.createManagedStudent(teacherId, fullName,
					Usernames.stem(fullName), suffix);
			classrooms.enroll(classroomId, created.account().id());
			return new CreatedStudent(created.account().id(), created.account().fullName(),
					created.account().username(), created.rawPassword());
		}).toList();
	}

	/** Cấp mật khẩu mới cho một em trong lớp; kiểm tra quyền chi tiết nằm ở {@link UserService}. */
	@Transactional
	String resetPassword(UUID classroomId, UUID studentId) {
		if (!classrooms.isEnrolled(classroomId, studentId)) {
			throw ApiException.notFound("Học sinh này không ở trong lớp.");
		}
		return users.resetManagedPassword(currentUser.requireId(), studentId);
	}

	private static String givenName(String fullName) {
		String name = fullName.strip();
		return name.substring(name.lastIndexOf(' ') + 1);
	}

	private String newJoinCode() {
		while (true) {
			StringBuilder code = new StringBuilder();
			random.ints(CODE_LENGTH, 0, CODE_ALPHABET.length())
					.forEach(index -> code.append(CODE_ALPHABET.charAt(index)));
			if (!classrooms.existsByJoinCode(code.toString())) {
				return code.toString();
			}
		}
	}
}
