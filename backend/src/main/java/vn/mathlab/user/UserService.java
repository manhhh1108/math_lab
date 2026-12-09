package vn.mathlab.user;

import java.security.SecureRandom;
import java.util.Collection;
import java.util.List;
import java.util.Locale;
import java.util.Optional;
import java.util.UUID;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import vn.mathlab.common.ApiErrorType;
import vn.mathlab.common.ApiException;
import vn.mathlab.common.FieldError;

/**
 * Cổng vào duy nhất của module {@code user} (ADR-0003 §2.2).
 *
 * <p>Mọi thao tác với mật khẩu đều khép kín ở đây: module {@code auth} gọi
 * {@link #verifyCredentials} và chỉ nhận về "đúng/sai", không bao giờ cầm được
 * chuỗi băm để tự so sánh.
 */
@Service
public class UserService {

	/**
	 * Mật khẩu do máy sinh để in lên phiếu: bỏ 0/o, 1/l/i để học sinh không gõ nhầm.
	 * 31 ký tự × 8 vị trí ≈ 2^39 khả năng, cộng giới hạn số lần đăng nhập theo IP,
	 * là đủ chặn đoán mò.
	 */
	private static final String PASSWORD_ALPHABET = "abcdefghjkmnpqrstuvwxyz23456789";
	private static final int PASSWORD_LENGTH = 8;

	private final UserRepository repository;
	private final PasswordEncoder passwordEncoder;
	private final ApplicationEventPublisher events;
	private final SecureRandom random = new SecureRandom();

	UserService(UserRepository repository, PasswordEncoder passwordEncoder,
			ApplicationEventPublisher events) {
		this.repository = repository;
		this.passwordEncoder = passwordEncoder;
		this.events = events;
	}

	/**
	 * Tạo tài khoản học sinh không cần email, do giáo viên tạo cho cả lớp.
	 *
	 * <p>Tên đăng nhập là {@code stem + suffix}, ví dụ {@code khoi.k7mp2q}. Nếu đã có
	 * người dùng thì đánh số vào sau phần tên: {@code khoi2.k7mp2q}, {@code khoi3.k7mp2q}…
	 *
	 * @param teacherId giáo viên tạo, người duy nhất được cấp lại mật khẩu về sau
	 * @param fullName  họ tên học sinh
	 * @param stem      phần tên, chỉ gồm chữ thường không dấu và chữ số
	 * @param suffix    phần đuôi, ví dụ {@code .k7mp2q}
	 * @return hồ sơ kèm mật khẩu gốc để in phiếu
	 */
	@Transactional
	public ManagedStudent createManagedStudent(UUID teacherId, String fullName, String stem,
			String suffix) {
		String username = stem + suffix;
		for (int number = 2; repository.existsByUsername(username); number++) {
			username = stem + number + suffix;
		}
		String rawPassword = newPassword();
		User user = User.managedStudent(username, passwordEncoder.encode(rawPassword),
				fullName.strip(), teacherId);
		return new ManagedStudent(repository.save(user).toAccount(), rawPassword);
	}

	/**
	 * Cấp mật khẩu mới cho học sinh quên mật khẩu.
	 *
	 * <p>Chỉ giáo viên đã tạo tài khoản mới được làm. Tài khoản em tự đăng ký bằng email
	 * thuộc về em: nếu giáo viên nào cũng đổi được mật khẩu thì có thể chiếm tài khoản đó.
	 *
	 * @return mật khẩu gốc mới, chỉ hiện một lần
	 * @throws ApiException 403 nếu tài khoản không do {@code teacherId} tạo
	 */
	@Transactional
	public String resetManagedPassword(UUID teacherId, UUID studentId) {
		User user = repository.findById(studentId)
				.orElseThrow(() -> ApiException.notFound("Không tìm thấy học sinh này."));
		if (!teacherId.equals(user.getCreatedBy())) {
			throw new ApiException(ApiErrorType.ACCESS_DENIED, HttpStatus.FORBIDDEN,
					"Chỉ cấp lại được mật khẩu cho tài khoản do thầy cô tạo. "
							+ "Em tự đăng ký bằng email thì cần tự đổi mật khẩu.");
		}
		String rawPassword = newPassword();
		user.changePasswordHash(passwordEncoder.encode(rawPassword));
		// Nghe đồng bộ trong cùng giao dịch: đổi mật khẩu và đăng xuất mọi máy cùng thành
		// công hoặc cùng thất bại, không có khoảng hở mà phiên cũ vẫn còn dùng được.
		events.publishEvent(new PasswordResetEvent(studentId));
		return rawPassword;
	}

	private String newPassword() {
		StringBuilder password = new StringBuilder(PASSWORD_LENGTH);
		random.ints(PASSWORD_LENGTH, 0, PASSWORD_ALPHABET.length())
				.forEach(index -> password.append(PASSWORD_ALPHABET.charAt(index)));
		return password.toString();
	}

	/**
	 * Tạo tài khoản mới.
	 *
	 * @param command thông tin đăng ký
	 * @return hồ sơ vừa tạo
	 * @throws ApiException 409 nếu email đã được dùng
	 */
	@Transactional
	public UserAccount register(RegisterUserCommand command) {
		String email = normalizeEmail(command.email());
		if (repository.existsByEmail(email)) {
			throw new ApiException(ApiErrorType.EMAIL_ALREADY_USED, HttpStatus.CONFLICT,
					"Email này đã được đăng ký. Hãy đăng nhập hoặc dùng email khác.",
					List.of(new FieldError("email", "Email đã được đăng ký.")));
		}

		User user = new User(email, passwordEncoder.encode(command.rawPassword()),
				command.fullName().trim(), command.role());
		return repository.saveAndFlush(user).toAccount();
	}

	/**
	 * Đối chiếu thông tin đăng nhập và mật khẩu.
	 *
	 * <p>{@code login} có ký tự {@code @} thì là email, còn lại là tên đăng nhập của tài
	 * khoản do giáo viên tạo (tên đăng nhập không bao giờ chứa {@code @}).
	 *
	 * <p>Khi không tìm thấy email, vẫn chạy một lần băm giả để thời gian phản hồi
	 * của "sai email" và "sai mật khẩu" gần như nhau — chặn kiểu dò xem email nào
	 * đã tồn tại trong hệ thống bằng cách đo thời gian.
	 *
	 * @param login       email hoặc tên đăng nhập
	 * @param rawPassword mật khẩu gốc người dùng nhập
	 * @return hồ sơ nếu đúng thông tin, rỗng nếu sai
	 */
	@Transactional(readOnly = true)
	public Optional<UserAccount> verifyCredentials(String login, String rawPassword) {
		String normalized = normalizeEmail(login);
		Optional<User> found = normalized.contains("@") ? repository.findByEmail(normalized)
				: repository.findByUsername(normalized);
		if (found.isEmpty()) {
			passwordEncoder.matches(rawPassword, DUMMY_HASH);
			return Optional.empty();
		}

		User user = found.get();
		if (!passwordEncoder.matches(rawPassword, user.getPasswordHash())) {
			return Optional.empty();
		}
		return Optional.of(user.toAccount());
	}

	/**
	 * @param id định danh người dùng
	 * @return hồ sơ nếu tồn tại
	 */
	@Transactional(readOnly = true)
	public Optional<UserAccount> findById(UUID id) {
		return repository.findById(id).map(User::toAccount);
	}

	/**
	 * @param id định danh người dùng
	 * @return hồ sơ
	 * @throws ApiException 404 nếu không tồn tại
	 */
	@Transactional(readOnly = true)
	public UserAccount getById(UUID id) {
		return findById(id).orElseThrow(
				() -> ApiException.notFound("Không tìm thấy người dùng " + id + "."));
	}

	/** Lấy nhiều hồ sơ bằng <strong>một</strong> truy vấn, tránh N+1 khi hiện danh sách lớp. */
	@Transactional(readOnly = true)
	public List<UserAccount> findAllById(Collection<UUID> ids) {
		return repository.findAllById(ids).stream().map(User::toAccount).toList();
	}

	private static String normalizeEmail(String email) {
		return email.trim().toLowerCase(Locale.ROOT);
	}

	/** Chuỗi băm BCrypt hợp lệ của một mật khẩu ngẫu nhiên, chỉ để tốn thời gian. */
	private static final String DUMMY_HASH =
			"$2a$12$C6UzMDM.H6dfI/f/IKcEe.7a9pQ0oG0SCSn9xk1LZcqj2hV2wBPOq";
}
