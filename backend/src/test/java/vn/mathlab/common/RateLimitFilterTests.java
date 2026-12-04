package vn.mathlab.common;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyInt;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.time.Duration;
import java.util.Optional;
import java.util.UUID;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.mockito.junit.jupiter.MockitoSettings;
import org.mockito.quality.Strictness;
import org.springframework.http.ProblemDetail;
import org.springframework.http.converter.json.ProblemDetailJacksonMixin;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RestController;
import tools.jackson.databind.json.JsonMapper;

/**
 * Bộ lọc giới hạn tốc độ: chọn đúng cách đếm cho từng đường dẫn và trả lỗi
 * đúng chuẩn RFC 7807 (ADR-0004 §2.3).
 */
@ExtendWith(MockitoExtension.class)
@MockitoSettings(strictness = Strictness.LENIENT)
class RateLimitFilterTests {

	private static final UUID CO_LAN = UUID.randomUUID();

	@RestController
	static class DummyController {

		@PostMapping("/api/auth/login")
		String login() {
			return "ok";
		}

		@GetMapping("/api/share/abc123")
		String share() {
			return "ok";
		}

		@GetMapping("/api/experiments")
		String experiments() {
			return "ok";
		}

		@GetMapping("/actuator/health")
		String health() {
			return "ok";
		}
	}

	@Mock
	private RateLimiter limiter;

	@Mock
	private CurrentUser currentUser;

	private MockMvc mockMvc;

	private void build(boolean enabled) {
		RateLimitProperties properties =
				new RateLimitProperties(enabled, Duration.ofMinutes(1), 60, 120, 300);
		// Phải gắn mixin của Spring đúng như Spring Boot vẫn làm cho ObjectMapper
		// của ứng dụng. Thiếu nó, ProblemDetail bị tuần tự hoá thành
		// {"properties":{...}} thay vì phẳng ra như RFC 7807 quy định — test sẽ
		// xanh với một định dạng mà client không hiểu.
		mockMvc = MockMvcBuilders.standaloneSetup(new DummyController())
				.addFilters(new RateLimitFilter(limiter, properties, currentUser,
						JsonMapper.builder()
								.addMixIn(ProblemDetail.class, ProblemDetailJacksonMixin.class)
								.build()))
				.build();
	}

	@BeforeEach
	void setUp() {
		when(limiter.tryConsume(any(), any(), anyInt(), any())).thenReturn(true);
		when(currentUser.id()).thenReturn(Optional.empty());
		build(true);
	}

	@Test
	void demDangNhapTheoDiaChiIp() throws Exception {
		mockMvc.perform(post("/api/auth/login")).andExpect(status().isOk());

		verify(limiter).tryConsume(eq("login:ip"), any(), eq(60), any());
	}

	@Test
	void demMoLinkChiaSeTheoDiaChiIp() throws Exception {
		mockMvc.perform(get("/api/share/abc123")).andExpect(status().isOk());

		verify(limiter).tryConsume(eq("share:ip"), any(), eq(120), any());
	}

	@Test
	void demCacApiConLaiTheoTaiKhoan() throws Exception {
		when(currentUser.id()).thenReturn(Optional.of(CO_LAN));

		mockMvc.perform(get("/api/experiments")).andExpect(status().isOk());

		// Đếm theo tài khoản chứ không theo IP: cả phòng máy dùng chung một IP
		// NAT của trường, đếm theo IP là phạt oan 40 học sinh cùng lúc.
		verify(limiter).tryConsume(eq("user"), eq(CO_LAN.toString()), eq(300), any());
	}

	@Test
	void khachGoiApiKhacThiKhongDemGi() throws Exception {
		mockMvc.perform(get("/api/experiments")).andExpect(status().isOk());

		// Khách sẽ bị chặn ở tầng xác thực, không cần tốn một lượt đếm.
		verify(limiter, never()).tryConsume(eq("user"), any(), anyInt(), any());
	}

	@Test
	void khongDungToiDuongDanNgoaiApi() throws Exception {
		mockMvc.perform(get("/actuator/health")).andExpect(status().isOk());

		verify(limiter, never()).tryConsume(any(), any(), anyInt(), any());
	}

	@Test
	void tatCauHinhThiKhongDemGiCa() throws Exception {
		build(false);

		mockMvc.perform(post("/api/auth/login")).andExpect(status().isOk());

		verify(limiter, never()).tryConsume(any(), any(), anyInt(), any());
	}

	@Test
	void vuotNguongThiTra429KemProblemDetailTiengViet() throws Exception {
		when(limiter.tryConsume(any(), any(), anyInt(), any())).thenReturn(false);

		mockMvc.perform(post("/api/auth/login"))
				.andExpect(status().isTooManyRequests())
				.andExpect(header().string("Retry-After", "60"))
				.andExpect(jsonPath("$.type")
						.value("https://mathlab.vn/errors/too-many-requests"))
				.andExpect(jsonPath("$.detail").value(
						"Hệ thống nhận quá nhiều yêu cầu từ máy của em. Hãy chờ một lát rồi thử lại."))
				.andExpect(jsonPath("$.timestamp").exists());
	}

	@Test
	void docDiaChiThatPhiaSauProxy() throws Exception {
		mockMvc.perform(post("/api/auth/login").header("X-Forwarded-For", "203.0.113.9, 10.0.0.1"))
				.andExpect(status().isOk());

		verify(limiter).tryConsume(eq("login:ip"), eq("203.0.113.9"), anyInt(), any());
	}
}
