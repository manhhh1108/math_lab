package vn.mathlab.common;

import java.time.Instant;
import java.util.Comparator;
import java.util.List;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.dao.OptimisticLockingFailureException;
import org.springframework.http.HttpStatus;
import org.springframework.http.ProblemDetail;
import org.springframework.http.converter.HttpMessageNotReadableException;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.authorization.AuthorizationDeniedException;
import org.springframework.security.core.AuthenticationException;
import org.springframework.validation.BindException;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.web.method.annotation.MethodArgumentTypeMismatchException;
import org.springframework.web.servlet.resource.NoResourceFoundException;

/**
 * Chuẩn hoá mọi lỗi HTTP theo RFC 7807 (ADR-0003 §2.3).
 *
 * <p>Mỗi phản hồi lỗi đều có {@code type}, {@code title}, {@code status},
 * {@code detail}, {@code timestamp} và — khi lỗi gắn với dữ liệu nhập — danh
 * sách {@code errors} theo từng trường, viết bằng tiếng Việt để hiện thẳng lên
 * giao diện cho giáo viên và học sinh.
 */
@RestControllerAdvice
public class GlobalExceptionHandler {

	private static final Logger log = LoggerFactory.getLogger(GlobalExceptionHandler.class);

	@ExceptionHandler(ApiException.class)
	ProblemDetail handleApiException(ApiException exception) {
		return problem(exception.errorType(), exception.status(), exception.getMessage(),
				exception.errors());
	}

	/** Lỗi từ {@code @Valid} trên request body hoặc đối tượng binding. */
	@ExceptionHandler({ MethodArgumentNotValidException.class, BindException.class })
	ProblemDetail handleBindException(BindException exception) {
		List<FieldError> errors = exception.getFieldErrors().stream()
				.map(error -> new FieldError(error.getField(),
						error.getDefaultMessage() == null ? "Giá trị không hợp lệ"
								: error.getDefaultMessage()))
				.sorted(Comparator.comparing(FieldError::field))
				.toList();

		return problem(ApiErrorType.VALIDATION_FAILED, HttpStatus.BAD_REQUEST,
				"Dữ liệu gửi lên chưa hợp lệ, vui lòng kiểm tra lại các trường được liệt kê.",
				errors);
	}

	/** JSON gửi lên sai cú pháp hoặc sai kiểu dữ liệu. */
	@ExceptionHandler(HttpMessageNotReadableException.class)
	ProblemDetail handleUnreadableBody(HttpMessageNotReadableException exception) {
		log.debug("Không đọc được thân yêu cầu", exception);
		return problem(ApiErrorType.VALIDATION_FAILED, HttpStatus.BAD_REQUEST,
				"Không đọc được dữ liệu JSON gửi lên.", List.of());
	}

	@ExceptionHandler(NoResourceFoundException.class)
	ProblemDetail handleNoResource(NoResourceFoundException exception) {
		return problem(ApiErrorType.RESOURCE_NOT_FOUND, HttpStatus.NOT_FOUND,
				"Không tìm thấy đường dẫn " + exception.getResourcePath() + ".", List.of());
	}

	/** Ví dụ: id trên đường dẫn không phải UUID. */
	@ExceptionHandler(MethodArgumentTypeMismatchException.class)
	ProblemDetail handleTypeMismatch(MethodArgumentTypeMismatchException exception) {
		return problem(ApiErrorType.VALIDATION_FAILED, HttpStatus.BAD_REQUEST,
				"Giá trị của \"" + exception.getName() + "\" không hợp lệ.", List.of());
	}

	/** Hai yêu cầu cùng sửa một bản ghi: {@code @Version} cho đúng một yêu cầu thắng. */
	@ExceptionHandler(OptimisticLockingFailureException.class)
	ProblemDetail handleOptimisticLock(OptimisticLockingFailureException exception) {
		log.debug("Xung đột khoá lạc quan", exception);
		return problem(ApiErrorType.CONFLICT, HttpStatus.CONFLICT,
				"Dữ liệu vừa được sửa ở nơi khác. Hãy tải lại trước khi lưu.", List.of());
	}

	/**
	 * Phân quyền ở mức phương thức ({@code @PreAuthorize}) ném lỗi từ
	 * <strong>bên trong</strong> controller, tức là sau khi chuỗi filter đã chạy
	 * xong, nên {@code ProblemDetailSecurityHandler} không với tới. Thiếu hàm này
	 * thì lỗi rơi vào nhánh catch-all bên dưới và trả 500 — vừa sai mã trạng
	 * thái, vừa làm Frontend tưởng máy chủ hỏng.
	 */
	@ExceptionHandler(AuthorizationDeniedException.class)
	ProblemDetail handleAuthorizationDenied(AuthorizationDeniedException exception) {
		log.debug("Từ chối truy cập", exception);
		return problem(ApiErrorType.ACCESS_DENIED, HttpStatus.FORBIDDEN,
				"Tài khoản của bạn không có quyền thực hiện thao tác này.", List.of());
	}

	@ExceptionHandler(AccessDeniedException.class)
	ProblemDetail handleAccessDenied(AccessDeniedException exception) {
		log.debug("Từ chối truy cập", exception);
		return problem(ApiErrorType.ACCESS_DENIED, HttpStatus.FORBIDDEN,
				"Tài khoản của bạn không có quyền thực hiện thao tác này.", List.of());
	}

	@ExceptionHandler(AuthenticationException.class)
	ProblemDetail handleAuthentication(AuthenticationException exception) {
		log.debug("Chưa xác thực", exception);
		return problem(ApiErrorType.UNAUTHENTICATED, HttpStatus.UNAUTHORIZED,
				"Vui lòng đăng nhập để tiếp tục.", List.of());
	}

	/**
	 * Lưới an toàn cuối cùng: ghi log đầy đủ ở máy chủ nhưng **không** để lộ
	 * stack trace hay thông tin nội bộ ra ngoài cho client.
	 */
	@ExceptionHandler(Exception.class)
	ProblemDetail handleUnexpected(Exception exception) {
		log.error("Lỗi không mong muốn", exception);
		return problem(ApiErrorType.INTERNAL_ERROR, HttpStatus.INTERNAL_SERVER_ERROR,
				"Máy chủ gặp sự cố không mong muốn. Vui lòng thử lại sau.", List.of());
	}

	private ProblemDetail problem(ApiErrorType errorType, HttpStatus status, String detail,
			List<FieldError> errors) {
		ProblemDetail problem = ProblemDetail.forStatusAndDetail(status, detail);
		problem.setType(errorType.type());
		problem.setTitle(errorType.title());
		problem.setProperty("timestamp", Instant.now());
		if (!errors.isEmpty()) {
			problem.setProperty("errors", errors);
		}
		return problem;
	}
}
