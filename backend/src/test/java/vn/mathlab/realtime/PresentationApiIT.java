package vn.mathlab.realtime;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.util.UUID;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.request.RequestPostProcessor;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.node.ObjectNode;
import vn.mathlab.ApiIntegrationTest;

/**
 * API mở/đóng phiên trình chiếu, chạy qua chuỗi bảo mật thật (ADR-0004 §2.4).
 */
class PresentationApiIT extends ApiIntegrationTest {

	private RequestPostProcessor chuBai;
	private UUID baiId;
	private UUID BAI;

	@BeforeEach
	void taoBaiThat() throws Exception {
		chuBai = account("TEACHER", "Chủ bài");
		ObjectNode body = MAPPER.createObjectNode();
		body.set("spec", example("linear-function-spec.json"));
		body.put("visibility", "PRIVATE");
		JsonNode created = send(post("/api/experiments"), chuBai, body.toString());
		baiId = UUID.fromString(created.get("id").asString());
		BAI = UUID.fromString(jdbc.queryForObject(
				"SELECT current_version_id::text FROM experiments WHERE id = ?::uuid",
				String.class, created.get("id").asString()));
	}

	private String moPhien(RequestPostProcessor giaoVien) throws Exception {
		return send(post("/api/presentations"), giaoVien,
				"{\"experimentId\":\"" + baiId + "\"}").get("sessionCode").asString();
	}

	@Test
	void giaoVienMoDuocPhienVaNhanMaChoCaLop() throws Exception {
		mockMvc.perform(post("/api/presentations").with(chuBai)
				.contentType(MediaType.APPLICATION_JSON)
				.content("{\"experimentId\":\"" + baiId + "\"}"))
				.andExpect(status().isCreated())
				.andExpect(jsonPath("$.sessionCode").isNotEmpty())
				.andExpect(jsonPath("$.experimentVersionId").value(BAI.toString()));
	}

	@Test
	void giaoVienKhacKhongTrinhChieuDuocBaiRiengTuCuaNguoiTa() throws Exception {
		// Đoán trúng id bài không cho quyền gì cả: currentVersion kiểm tra quyền
		// đọc và trả 404 thay vì 403, để không xác nhận là bài đó có tồn tại.
		mockMvc.perform(post("/api/presentations").with(account("TEACHER", "Thầy Nam"))
				.contentType(MediaType.APPLICATION_JSON)
				.content("{\"experimentId\":\"" + baiId + "\"}"))
				.andExpect(status().isNotFound());
	}

	@Test
	void hocSinhKhongDuocMoPhien() throws Exception {
		mockMvc.perform(post("/api/presentations").with(account("STUDENT"))
				.contentType(MediaType.APPLICATION_JSON)
				.content("{\"experimentId\":\"" + baiId + "\"}"))
				.andExpect(status().isForbidden())
				.andExpect(jsonPath("$.type").value("https://mathlab.vn/errors/access-denied"));
	}

	@Test
	void khachChuaDangNhapKhongMoDuocPhien() throws Exception {
		mockMvc.perform(post("/api/presentations")
				.contentType(MediaType.APPLICATION_JSON)
				.content("{\"experimentId\":\"" + baiId + "\"}"))
				.andExpect(status().isUnauthorized());
	}

	@Test
	void hocSinhTraMaDeVaoXemVaNhanDuocDeBai() throws Exception {
		String code = moPhien(chuBai);

		mockMvc.perform(get("/api/presentations/" + code).with(account("STUDENT")))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.experimentVersionId").value(BAI.toString()))
				.andExpect(jsonPath("$.spec.title").isNotEmpty())
				.andExpect(jsonPath("$.spec.parameters").isArray());
	}

	@Test
	void deBaiGuiChoHocSinhKhongChuaDapAn() throws Exception {
		String code = moPhien(chuBai);

		// Biết mã phiên đủ để xem giáo viên giảng, nhưng không bao giờ đủ để
		// thấy đáp án (ADR-0004 §2.2).
		String json = mockMvc.perform(get("/api/presentations/" + code).with(account("STUDENT")))
				.andExpect(status().isOk())
				.andReturn().getResponse().getContentAsString(java.nio.charset.StandardCharsets.UTF_8);
		assertThat(json).doesNotContain("expectedAnswer");
	}

	@Test
	void maKhongTonTaiThiBao404() throws Exception {
		mockMvc.perform(get("/api/presentations/ZZZZZZ").with(account("STUDENT")))
				.andExpect(status().isNotFound())
				.andExpect(jsonPath("$.type").value("https://mathlab.vn/errors/resource-not-found"));
	}

	@Test
	void giaoVienKhacKhongDongDuocPhienCuaNguoiTa() throws Exception {
		String code = moPhien(chuBai);

		// Biết mã phiên không có nghĩa là có quyền với phiên đó.
		mockMvc.perform(delete("/api/presentations/" + code).with(account("TEACHER", "Thầy Nam")))
				.andExpect(status().isForbidden());

		mockMvc.perform(get("/api/presentations/" + code).with(account("STUDENT")))
				.andExpect(status().isOk());
	}

	@Test
	void chuPhienDongDuocVaPhienBienMat() throws Exception {
		String code = moPhien(chuBai);

		mockMvc.perform(delete("/api/presentations/" + code).with(chuBai))
				.andExpect(status().isNoContent());

		mockMvc.perform(get("/api/presentations/" + code).with(account("STUDENT")))
				.andExpect(status().isNotFound());
	}

	@Test
	void maPhienKhongPhanBietHoaThuong() throws Exception {
		String code = moPhien(chuBai);

		assertThat(code).isUpperCase();
		mockMvc.perform(get("/api/presentations/" + code.toLowerCase(java.util.Locale.ROOT))
				.with(account("STUDENT")))
				.andExpect(status().isOk());
	}
}
