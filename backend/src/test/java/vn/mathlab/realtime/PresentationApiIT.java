package vn.mathlab.realtime;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.util.UUID;
import org.junit.jupiter.api.Test;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.request.RequestPostProcessor;
import vn.mathlab.ApiIntegrationTest;

/**
 * API mở/đóng phiên trình chiếu, chạy qua chuỗi bảo mật thật (ADR-0004 §2.4).
 */
class PresentationApiIT extends ApiIntegrationTest {

	private static final UUID BAI = UUID.randomUUID();

	private String moPhien(RequestPostProcessor giaoVien) throws Exception {
		return send(post("/api/presentations"), giaoVien,
				"{\"experimentVersionId\":\"" + BAI + "\"}").get("sessionCode").asString();
	}

	@Test
	void giaoVienMoDuocPhienVaNhanMaChoCaLop() throws Exception {
		mockMvc.perform(post("/api/presentations").with(account("TEACHER"))
				.contentType(MediaType.APPLICATION_JSON)
				.content("{\"experimentVersionId\":\"" + BAI + "\"}"))
				.andExpect(status().isCreated())
				.andExpect(jsonPath("$.sessionCode").isNotEmpty())
				.andExpect(jsonPath("$.experimentVersionId").value(BAI.toString()));
	}

	@Test
	void hocSinhKhongDuocMoPhien() throws Exception {
		mockMvc.perform(post("/api/presentations").with(account("STUDENT"))
				.contentType(MediaType.APPLICATION_JSON)
				.content("{\"experimentVersionId\":\"" + BAI + "\"}"))
				.andExpect(status().isForbidden())
				.andExpect(jsonPath("$.type").value("https://mathlab.vn/errors/access-denied"));
	}

	@Test
	void khachChuaDangNhapKhongMoDuocPhien() throws Exception {
		mockMvc.perform(post("/api/presentations")
				.contentType(MediaType.APPLICATION_JSON)
				.content("{\"experimentVersionId\":\"" + BAI + "\"}"))
				.andExpect(status().isUnauthorized());
	}

	@Test
	void hocSinhTraMaDeBietDangTrinhChieuBaiNao() throws Exception {
		String code = moPhien(account("TEACHER"));

		mockMvc.perform(get("/api/presentations/" + code).with(account("STUDENT")))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.experimentVersionId").value(BAI.toString()));
	}

	@Test
	void maKhongTonTaiThiBao404() throws Exception {
		mockMvc.perform(get("/api/presentations/ZZZZZZ").with(account("STUDENT")))
				.andExpect(status().isNotFound())
				.andExpect(jsonPath("$.type").value("https://mathlab.vn/errors/resource-not-found"));
	}

	@Test
	void giaoVienKhacKhongDongDuocPhienCuaNguoiTa() throws Exception {
		String code = moPhien(account("TEACHER", "Cô Lan"));

		// Biết mã phiên không có nghĩa là có quyền với phiên đó.
		mockMvc.perform(delete("/api/presentations/" + code).with(account("TEACHER", "Thầy Nam")))
				.andExpect(status().isForbidden());

		mockMvc.perform(get("/api/presentations/" + code).with(account("STUDENT")))
				.andExpect(status().isOk());
	}

	@Test
	void chuPhienDongDuocVaPhienBienMat() throws Exception {
		RequestPostProcessor coLan = account("TEACHER");
		String code = moPhien(coLan);

		mockMvc.perform(delete("/api/presentations/" + code).with(coLan))
				.andExpect(status().isNoContent());

		mockMvc.perform(get("/api/presentations/" + code).with(account("STUDENT")))
				.andExpect(status().isNotFound());
	}

	@Test
	void maPhienKhongPhanBietHoaThuong() throws Exception {
		String code = moPhien(account("TEACHER"));

		assertThat(code).isUpperCase();
		mockMvc.perform(get("/api/presentations/" + code.toLowerCase(java.util.Locale.ROOT))
				.with(account("STUDENT")))
				.andExpect(status().isOk());
	}
}
