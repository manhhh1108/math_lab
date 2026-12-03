package vn.mathlab.experiment;

import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.jwt;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.nio.charset.StandardCharsets;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.webmvc.test.autoconfigure.WebMvcTest;
import org.springframework.context.annotation.Import;
import org.springframework.core.io.ClassPathResource;
import org.springframework.http.MediaType;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.test.context.TestPropertySource;
import org.springframework.test.web.servlet.MockMvc;
import vn.mathlab.auth.SecurityConfig;
import vn.mathlab.common.GlobalExceptionHandler;
import vn.mathlab.common.ProblemDetailSecurityHandler;

/**
 * Chứng minh chuỗi filter bảo mật thật sự chặn đúng người (ADR-0004 §2.2).
 *
 * <p>Bài test này cố ý {@code @Import(SecurityConfig.class)}. Nếu thiếu dòng đó,
 * lát cắt {@code @WebMvcTest} sẽ chạy mà không có bảo mật nào cả: mọi yêu cầu
 * đều 200 và {@code @PreAuthorize} bị bỏ qua hoàn toàn — test vẫn xanh nhưng
 * không chứng minh được điều gì.
 */
@WebMvcTest(controllers = ExperimentSpecController.class)
@Import({ SecurityConfig.class, ProblemDetailSecurityHandler.class,
		ExperimentSpecValidator.class, GlobalExceptionHandler.class })
@TestPropertySource(properties = {
		"mathlab.contracts.location=classpath:contracts/",
		"mathlab.auth.jwt-secret=khoa-bi-mat-chi-dung-trong-test-du-32-ky-tu",
		"mathlab.auth.issuer=https://test.mathlab.vn",
		"mathlab.auth.access-token-ttl=15m",
		"mathlab.auth.refresh-token-ttl=7d",
})
class ApiSecurityTests {

	@Autowired
	private MockMvc mockMvc;

	private static String baiMau() throws Exception {
		return new ClassPathResource("contracts/examples/linear-function-spec.json")
				.getContentAsString(StandardCharsets.UTF_8);
	}

	@Test
	void khachChuaDangNhapNhan401KemProblemDetail() throws Exception {
		mockMvc.perform(post("/api/experiments/validate")
				.contentType(MediaType.APPLICATION_JSON)
				.content(baiMau()))
				.andExpect(status().isUnauthorized())
				.andExpect(jsonPath("$.type").value("https://mathlab.vn/errors/unauthenticated"))
				.andExpect(jsonPath("$.detail").value("Vui lòng đăng nhập để tiếp tục."))
				.andExpect(jsonPath("$.timestamp").exists());
	}

	@Test
	void hocSinhBiTuChoi403VìSoanBaiLaViecCuaGiaoVien() throws Exception {
		mockMvc.perform(post("/api/experiments/validate")
				.with(jwt().authorities(new SimpleGrantedAuthority("ROLE_STUDENT")))
				.contentType(MediaType.APPLICATION_JSON)
				.content(baiMau()))
				.andExpect(status().isForbidden())
				.andExpect(jsonPath("$.type").value("https://mathlab.vn/errors/access-denied"))
				.andExpect(jsonPath("$.title").value("Không có quyền thực hiện thao tác này"));
	}

	@Test
	void giaoVienSoanBaiDuocBinhThuong() throws Exception {
		mockMvc.perform(post("/api/experiments/validate")
				.with(jwt().authorities(new SimpleGrantedAuthority("ROLE_TEACHER")))
				.contentType(MediaType.APPLICATION_JSON)
				.content(baiMau()))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.engine").value("graph2d"));
	}

	@Test
	void quanTriVienCungSoanBaiDuoc() throws Exception {
		mockMvc.perform(post("/api/experiments/validate")
				.with(jwt().authorities(new SimpleGrantedAuthority("ROLE_ADMIN")))
				.contentType(MediaType.APPLICATION_JSON)
				.content(baiMau()))
				.andExpect(status().isOk());
	}
}
