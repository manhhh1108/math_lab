package vn.mathlab.common;

import org.springframework.boot.context.properties.EnableConfigurationProperties;
import org.springframework.boot.web.servlet.FilterRegistrationBean;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import tools.jackson.databind.ObjectMapper;

/**
 * Chặn Spring Boot tự gắn {@link RateLimitFilter} vào chuỗi servlet.
 *
 * <p>Mọi bean kiểu {@code Filter} đều được Boot tự đăng ký, và chuỗi servlet
 * chạy <strong>trước</strong> chuỗi filter của Spring Security. Nếu để nguyên,
 * bộ lọc sẽ chạy khi {@code SecurityContext} còn rỗng: mọi yêu cầu trông như
 * của khách, nên hạn mức theo tài khoản không bao giờ có hiệu lực. Tệ hơn,
 * {@code OncePerRequestFilter} sẽ bỏ qua lần chạy thứ hai ở đúng chỗ cần thiết.
 *
 * <p>Tắt đăng ký tự động ở đây; {@code SecurityConfig} mới là nơi đặt bộ lọc
 * vào đúng vị trí, ngay sau bước giải mã JWT.
 */
@Configuration
@EnableConfigurationProperties(RateLimitProperties.class)
class RateLimitConfig {

	@Bean
	RateLimitFilter rateLimitFilter(RateLimiter limiter, RateLimitProperties properties,
			CurrentUser currentUser, ObjectMapper objectMapper) {
		return new RateLimitFilter(limiter, properties, currentUser, objectMapper);
	}

	@Bean
	FilterRegistrationBean<RateLimitFilter> rateLimitFilterRegistration(RateLimitFilter filter) {
		FilterRegistrationBean<RateLimitFilter> registration = new FilterRegistrationBean<>(filter);
		registration.setEnabled(false);
		return registration;
	}
}
