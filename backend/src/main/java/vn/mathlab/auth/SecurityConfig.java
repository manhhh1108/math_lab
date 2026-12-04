package vn.mathlab.auth;

import com.nimbusds.jose.jwk.source.ImmutableSecret;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.ObjectProvider;
import java.nio.charset.StandardCharsets;
import java.util.List;
import javax.crypto.SecretKey;
import javax.crypto.spec.SecretKeySpec;
import org.springframework.boot.context.properties.EnableConfigurationProperties;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
import org.springframework.security.config.annotation.method.configuration.EnableMethodSecurity;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configuration.EnableWebSecurity;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.core.GrantedAuthority;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.oauth2.jose.jws.MacAlgorithm;
import org.springframework.security.oauth2.jwt.JwtDecoder;
import org.springframework.security.oauth2.jwt.JwtEncoder;
import org.springframework.security.oauth2.jwt.NimbusJwtDecoder;
import org.springframework.security.oauth2.jwt.NimbusJwtEncoder;
import org.springframework.security.oauth2.server.resource.authentication.JwtAuthenticationConverter;
import org.springframework.security.oauth2.server.resource.web.authentication.BearerTokenAuthenticationFilter;
import org.springframework.security.web.SecurityFilterChain;
import vn.mathlab.common.ProblemDetailSecurityHandler;
import vn.mathlab.common.RateLimitFilter;

/**
 * Chuỗi filter bảo mật của toàn hệ thống (ADR-0004 §2.2).
 *
 * <p>API hoàn toàn <strong>stateless</strong>: không session, không cookie định
 * danh, nên cũng tắt CSRF (không có cookie thì không có tấn công CSRF). Danh
 * tính đi kèm từng yêu cầu dưới dạng {@code Authorization: Bearer <JWT>}.
 */
@Configuration
@EnableWebSecurity
@EnableMethodSecurity
@EnableConfigurationProperties(AuthProperties.class)
// Để `public` (khác với Entity và Repository vốn đóng kín trong module) nhằm cho
// test lát cắt ở module khác `@Import` được đúng chuỗi filter thật. Nếu không,
// @WebMvcTest sẽ chạy mà không có bảo mật và cho cảm giác an toàn giả tạo.
public class SecurityConfig {

	private static final Logger log = LoggerFactory.getLogger(SecurityConfig.class);

	/** Thuật toán ký access token, dùng chung với {@link AccessTokenService}. */
	static final MacAlgorithm JWS_ALGORITHM = MacAlgorithm.HS256;

	/** Đường dẫn ai cũng vào được, kể cả khi chưa đăng nhập. */
	private static final String[] PUBLIC_PATHS = {
			"/api/auth/register",
			"/api/auth/login",
			"/api/auth/refresh",
			"/api/auth/logout",
			"/api/openapi.json",
			"/api/openapi.json/**",
			"/api/docs/**",
			"/swagger-ui/**",
			"/actuator/health",
			"/actuator/health/**",
			// Bắt tay WebSocket phải đi qua được tầng HTTP: trình duyệt KHÔNG cho
			// đặt header Authorization khi mở WebSocket, nên chặn ở đây là chặn
			// luôn mọi kết nối trình chiếu. Việc xác thực diễn ra ngay sau đó, ở
			// khung STOMP CONNECT — xem StompAuthInterceptor, nơi token sai hoặc
			// thiếu sẽ làm kết nối bị từ chối trước khi gửi/nhận được gì.
			"/ws",
			"/ws/**",
	};

	@Bean
	SecurityFilterChain securityFilterChain(HttpSecurity http, JwtDecoder jwtDecoder,
			ProblemDetailSecurityHandler problemDetailHandler,
			ObjectProvider<RateLimitFilter> rateLimitFilter) throws Exception {
		http
				.csrf(csrf -> csrf.disable())
				.sessionManagement(session -> session
						.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
				.authorizeHttpRequests(requests -> requests
						.requestMatchers(PUBLIC_PATHS).permitAll()
						.requestMatchers(HttpMethod.GET, "/api/share/*").permitAll()
						// Cho phép preflight của trình duyệt đi qua.
						.requestMatchers(HttpMethod.OPTIONS, "/**").permitAll()
						.anyRequest().authenticated())
				.oauth2ResourceServer(oauth2 -> oauth2
						.jwt(jwt -> jwt.decoder(jwtDecoder)
								.jwtAuthenticationConverter(jwtAuthenticationConverter()))
						.authenticationEntryPoint(problemDetailHandler)
						.accessDeniedHandler(problemDetailHandler))
				// Bắt cả trường hợp yêu cầu không hề mang token.
				.exceptionHandling(handling -> handling
						.authenticationEntryPoint(problemDetailHandler)
						.accessDeniedHandler(problemDetailHandler));

		// Đặt SAU khi JWT đã được giải mã: nhờ vậy bộ đếm theo tài khoản biết
		// được ai đang gọi, thay vì gộp cả phòng máy vào một IP NAT.
		//
		// ObjectProvider vì các test lát cắt (@WebMvcTest) nạp SecurityConfig mà
		// không có Redis. Thiếu bộ lọc thì ghi log cảnh báo chứ không im lặng:
		// mất rate limit ngoài production là chuyện phải biết ngay.
		RateLimitFilter filter = rateLimitFilter.getIfAvailable();
		if (filter == null) {
			log.warn("Không có RateLimitFilter: API đang chạy mà KHÔNG giới hạn tốc độ gọi.");
		}
		else {
			http.addFilterAfter(filter, BearerTokenAuthenticationFilter.class);
		}
		return http.build();
	}

	@Bean
	SecretKey jwtSecretKey(AuthProperties properties) {
		return new SecretKeySpec(properties.jwtSecret().getBytes(StandardCharsets.UTF_8),
				JWS_ALGORITHM.getName());
	}

	@Bean
	JwtEncoder jwtEncoder(SecretKey secretKey) {
		return new NimbusJwtEncoder(new ImmutableSecret<>(secretKey));
	}

	@Bean
	JwtDecoder jwtDecoder(SecretKey secretKey) {
		return NimbusJwtDecoder.withSecretKey(secretKey).macAlgorithm(JWS_ALGORITHM).build();
	}

	/**
	 * Biến claim {@code role} trong JWT thành quyền {@code ROLE_*} của Spring
	 * Security, để {@code @PreAuthorize("hasRole('TEACHER')")} hoạt động.
	 */
	private static JwtAuthenticationConverter jwtAuthenticationConverter() {
		JwtAuthenticationConverter converter = new JwtAuthenticationConverter();
		// Claim `role` là một chuỗi đơn chứ không phải mảng, nên tự chuyển đổi
		// thay vì dùng JwtGrantedAuthoritiesConverter mặc định.
		converter.setJwtGrantedAuthoritiesConverter(jwt -> {
			String role = jwt.getClaimAsString(AccessTokenService.ROLE_CLAIM);
			if (role == null || role.isBlank()) {
				return List.of();
			}
			return List.<GrantedAuthority>of(new SimpleGrantedAuthority("ROLE_" + role));
		});
		return converter;
	}
}
