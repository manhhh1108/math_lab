package vn.mathlab.experiment;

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
import org.springframework.test.context.TestPropertySource;
import org.springframework.test.web.servlet.MockMvc;
import vn.mathlab.common.GlobalExceptionHandler;

/**
 * Kiểm chứng đầu-cuối tầng web: spec hợp lệ trả 200, spec sai trả lỗi RFC 7807
 * kèm danh sách {@code errors} theo từng trường.
 */
@WebMvcTest(controllers = ExperimentSpecController.class)
@Import({ ExperimentSpecValidator.class, GlobalExceptionHandler.class })
@TestPropertySource(properties = "mathlab.contracts.location=classpath:contracts/")
class ExperimentSpecControllerTests {

	@Autowired
	private MockMvc mockMvc;

	private static String baiMau() throws Exception {
		return new ClassPathResource("contracts/examples/linear-function-spec.json")
				.getContentAsString(StandardCharsets.UTF_8);
	}

	@Test
	void specHopLeTraVeTomTatBai() throws Exception {
		mockMvc.perform(post("/api/experiments/validate")
				.contentType(MediaType.APPLICATION_JSON)
				.content(baiMau()))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.engine").value("graph2d"))
				.andExpect(jsonPath("$.grade").value(8));
	}

	@Test
	void specSaiCauTrucTraVeProblemDetailTiengViet() throws Exception {
		mockMvc.perform(post("/api/experiments/validate")
				.contentType(MediaType.APPLICATION_JSON)
				.content("{\"title\":\"Thiếu gần hết mọi thứ\"}"))
				.andExpect(status().isBadRequest())
				.andExpect(jsonPath("$.type").value("https://mathlab.vn/errors/spec-schema-invalid"))
				.andExpect(jsonPath("$.title").value("Cấu trúc bài thí nghiệm không hợp lệ"))
				.andExpect(jsonPath("$.status").value(400))
				.andExpect(jsonPath("$.timestamp").exists())
				.andExpect(jsonPath("$.errors").isNotEmpty())
				.andExpect(jsonPath("$.errors[0].field").exists())
				.andExpect(jsonPath("$.errors[0].message").exists());
	}

	@Test
	void jsonSaiCuPhapTraVeLoiDocDuoc() throws Exception {
		mockMvc.perform(post("/api/experiments/validate")
				.contentType(MediaType.APPLICATION_JSON)
				.content("{khong-phai-json"))
				.andExpect(status().isBadRequest())
				.andExpect(jsonPath("$.type").value("https://mathlab.vn/errors/validation-failed"))
				.andExpect(jsonPath("$.detail").value("Không đọc được dữ liệu JSON gửi lên."));
	}
}
