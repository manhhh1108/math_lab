package vn.mathlab.common;

import java.util.List;
import org.springframework.http.HttpStatus;

/**
 * Lỗi nghiệp vụ có chủ đích, được {@link GlobalExceptionHandler} dịch thẳng
 * sang {@code ProblemDetail} theo RFC 7807.
 *
 * <p>Các module nghiệp vụ ném lớp này thay vì tự dựng {@code ResponseEntity},
 * nhờ đó định dạng lỗi của toàn hệ thống luôn đồng nhất.
 */
public class ApiException extends RuntimeException {

	private final ApiErrorType errorType;
	private final HttpStatus status;
	private final transient List<FieldError> errors;

	public ApiException(ApiErrorType errorType, HttpStatus status, String detail) {
		this(errorType, status, detail, List.of());
	}

	public ApiException(ApiErrorType errorType, HttpStatus status, String detail,
			List<FieldError> errors) {
		super(detail);
		this.errorType = errorType;
		this.status = status;
		this.errors = List.copyOf(errors);
	}

	public static ApiException notFound(String detail) {
		return new ApiException(ApiErrorType.RESOURCE_NOT_FOUND, HttpStatus.NOT_FOUND, detail);
	}

	public static ApiException specInvalid(String detail, List<FieldError> errors) {
		return new ApiException(ApiErrorType.SPEC_SCHEMA_INVALID, HttpStatus.BAD_REQUEST, detail,
				errors);
	}

	public ApiErrorType errorType() {
		return errorType;
	}

	public HttpStatus status() {
		return status;
	}

	public List<FieldError> errors() {
		return errors;
	}
}
