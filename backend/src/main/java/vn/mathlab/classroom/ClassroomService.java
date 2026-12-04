package vn.mathlab.classroom;

import java.security.SecureRandom;
import java.text.Collator;
import java.time.Clock;
import java.util.Comparator;
import java.util.List;
import java.util.Locale;
import java.util.UUID;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import vn.mathlab.classroom.ClassroomDtos.CreateRequest;
import vn.mathlab.classroom.ClassroomDtos.Student;
import vn.mathlab.classroom.ClassroomDtos.Summary;
import vn.mathlab.classroom.ClassroomRepository.SummaryRow;
import vn.mathlab.common.ApiException;
import vn.mathlab.common.CurrentUser;
import vn.mathlab.user.UserService;

@Service
class ClassroomService {

	/** Bỏ 0, O, 1, I, L để đọc to trong lớp không bị nhầm. */
	private static final String CODE_ALPHABET = "23456789ABCDEFGHJKMNPQRSTUVWXYZ";
	private static final int CODE_LENGTH = 6;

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
				.map(user -> new Student(user.id(), user.fullName()))
				// Sổ điểm Việt Nam xếp theo tên gọi (từ cuối cùng) rồi mới tới họ.
				.sorted(Comparator.comparing((Student student) -> givenName(student.fullName()), vietnamese)
						.thenComparing(Student::fullName, vietnamese))
				.toList();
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
