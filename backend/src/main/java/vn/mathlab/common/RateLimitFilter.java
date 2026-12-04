package vn.mathlab.common;

import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import java.io.IOException;
import java.time.Instant;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ProblemDetail;
import org.springframework.web.filter.OncePerRequestFilter;
import tools.jackson.databind.ObjectMapper;

/**
 * Chặn gọi API quá dày (ADR-0004 §2.3).
 *
 * <p>Hai cách đếm khác nhau cho hai loại rủi ro khác nhau:
 * <ul>
 *   <li><strong>Theo IP</strong> cho {@code /api/auth/login} và
 *       {@code /api/share/{token}} — hai đường vào duy nhất không cần đăng
 *       nhập, nên cũng là hai chỗ duy nhất có thể bị dò mật khẩu hoặc dò token
 *       hàng loạt.</li>
 *   <li><strong>Theo tài khoản</strong> cho phần còn lại. Đếm theo IP ở đây sẽ
 *       phạt oan cả phòng máy dùng chung một IP NAT.</li>
 * </ul>
 *
 * <p>Khai báo bằng {@code @Bean} trong {@link RateLimitConfig} chứ không phải
 * {@code @Component}: lát cắt {@code @WebMvcTest} tự nạp mọi bean kiểu
 * {@code Filter} được quét thấy, và sẽ gãy vì ở đó không có Redis.
 */
public class RateLimitFilter extends OncePerRequestFilter {

	private static final String LOGIN_PATH = "/api/auth/login";
	private static final String SHARE_PREFIX = "/api/share/";

	private final RateLimiter limiter;
	private final RateLimitProperties properties;
	private final CurrentUser currentUser;
	private final ObjectMapper objectMapper;

	RateLimitFilter(RateLimiter limiter, RateLimitProperties properties,
			CurrentUser currentUser, ObjectMapper objectMapper) {
		this.limiter = limiter;
		this.properties = properties;
		this.currentUser = currentUser;
		this.objectMapper = objectMapper;
	}

	@Override
	protected boolean shouldNotFilter(HttpServletRequest request) {
		return !properties.enabled() || !request.getRequestURI().startsWith("/api/");
	}

	@Override
	protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response,
			FilterChain chain) throws ServletException, IOException {
		if (allowed(request)) {
			chain.doFilter(request, response);
			return;
		}
		writeTooManyRequests(response);
	}

	private boolean allowed(HttpServletRequest request) {
		String path = request.getRequestURI();

		if (LOGIN_PATH.equals(path)) {
			return limiter.tryConsume("login:ip", clientIp(request), properties.loginPerIp(),
					properties.window());
		}
		if (path.startsWith(SHARE_PREFIX)) {
			return limiter.tryConsume("share:ip", clientIp(request), properties.sharePerIp(),
					properties.window());
		}
		return currentUser.id()
				.map(id -> limiter.tryConsume("user", id.toString(), properties.userRequests(),
						properties.window()))
				// Khách gọi các đường dẫn còn lại sẽ bị chặn ở tầng xác thực,
				// không cần đếm thêm ở đây.
				.orElse(true);
	}

	/**
	 * Địa chỉ của client. Chỉ đọc {@code X-Forwarded-For} khi chạy sau proxy mà
	 * ta tự dựng (nginx trong docker-compose); header này do client gửi được nên
	 * không bao giờ được tin cậy cho mục đích bảo mật, chỉ dùng để đếm.
	 */
	private static String clientIp(HttpServletRequest request) {
		String forwarded = request.getHeader("X-Forwarded-For");
		if (forwarded != null && !forwarded.isBlank()) {
			int comma = forwarded.indexOf(',');
			return (comma > 0 ? forwarded.substring(0, comma) : forwarded).trim();
		}
		return request.getRemoteAddr();
	}

	private void writeTooManyRequests(HttpServletResponse response) throws IOException {
		ProblemDetail problem = ProblemDetail.forStatusAndDetail(HttpStatus.TOO_MANY_REQUESTS,
				"Hệ thống nhận quá nhiều yêu cầu từ máy của em. Hãy chờ một lát rồi thử lại.");
		problem.setType(ApiErrorType.TOO_MANY_REQUESTS.type());
		problem.setTitle(ApiErrorType.TOO_MANY_REQUESTS.title());
		problem.setProperty("timestamp", Instant.now());

		response.setStatus(HttpStatus.TOO_MANY_REQUESTS.value());
		response.setContentType(MediaType.APPLICATION_PROBLEM_JSON_VALUE);
		response.setCharacterEncoding("UTF-8");
		// Giây còn lại của cửa sổ hiện tại, để client biết chờ bao lâu.
		response.setHeader("Retry-After", String.valueOf(properties.window().toSeconds()));
		objectMapper.writeValue(response.getWriter(), problem);
	}
}
