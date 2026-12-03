package vn.mathlab.common;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import java.io.IOException;
import java.time.Instant;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ProblemDetail;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.core.AuthenticationException;
import org.springframework.security.web.AuthenticationEntryPoint;
import org.springframework.security.web.access.AccessDeniedHandler;
import org.springframework.stereotype.Component;
import tools.jackson.databind.ObjectMapper;

/**
 * Trả lỗi 401 và 403 theo đúng chuẩn RFC 7807 như mọi lỗi khác.
 *
 * <p>Hai lỗi này phát sinh trong chuỗi filter của Spring Security, tức là
 * <em>trước khi</em> request chạm tới controller, nên
 * {@link GlobalExceptionHandler} không bắt được. Nếu không xử lý riêng, client
 * sẽ nhận về một trang lỗi trắng của servlet container với định dạng hoàn toàn
 * khác — buộc Frontend phải viết hai nhánh đọc lỗi.
 */
@Component
public class ProblemDetailSecurityHandler implements AuthenticationEntryPoint,
		AccessDeniedHandler {

	private final ObjectMapper objectMapper;

	ProblemDetailSecurityHandler(ObjectMapper objectMapper) {
		this.objectMapper = objectMapper;
	}

	@Override
	public void commence(HttpServletRequest request, HttpServletResponse response,
			AuthenticationException authException) throws IOException {
		write(response, HttpStatus.UNAUTHORIZED, ApiErrorType.UNAUTHENTICATED,
				"Vui lòng đăng nhập để tiếp tục.");
	}

	@Override
	public void handle(HttpServletRequest request, HttpServletResponse response,
			AccessDeniedException accessDeniedException) throws IOException {
		write(response, HttpStatus.FORBIDDEN, ApiErrorType.ACCESS_DENIED,
				"Tài khoản của bạn không có quyền thực hiện thao tác này.");
	}

	private void write(HttpServletResponse response, HttpStatus status, ApiErrorType errorType,
			String detail) throws IOException {
		ProblemDetail problem = ProblemDetail.forStatusAndDetail(status, detail);
		problem.setType(errorType.type());
		problem.setTitle(errorType.title());
		problem.setProperty("timestamp", Instant.now());

		response.setStatus(status.value());
		response.setContentType(MediaType.APPLICATION_PROBLEM_JSON_VALUE);
		response.setCharacterEncoding("UTF-8");
		objectMapper.writeValue(response.getWriter(), problem);
	}
}
