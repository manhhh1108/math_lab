package vn.mathlab.user;

import java.util.Collection;
import java.util.List;
import java.util.Locale;
import java.util.Optional;
import java.util.UUID;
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

	private final UserRepository repository;
	private final PasswordEncoder passwordEncoder;

	UserService(UserRepository repository, PasswordEncoder passwordEncoder) {
		this.repository = repository;
		this.passwordEncoder = passwordEncoder;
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
		return repository.save(user).toAccount();
	}

	/**
	 * Đối chiếu email và mật khẩu.
	 *
	 * <p>Khi không tìm thấy email, vẫn chạy một lần băm giả để thời gian phản hồi
	 * của "sai email" và "sai mật khẩu" gần như nhau — chặn kiểu dò xem email nào
	 * đã tồn tại trong hệ thống bằng cách đo thời gian.
	 *
	 * @param email       email đăng nhập
	 * @param rawPassword mật khẩu gốc người dùng nhập
	 * @return hồ sơ nếu đúng thông tin, rỗng nếu sai
	 */
	@Transactional(readOnly = true)
	public Optional<UserAccount> verifyCredentials(String email, String rawPassword) {
		Optional<User> found = repository.findByEmail(normalizeEmail(email));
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
