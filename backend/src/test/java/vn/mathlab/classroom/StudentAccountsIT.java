package vn.mathlab.classroom;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.nio.charset.StandardCharsets;
import java.util.UUID;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.ResultActions;
import org.springframework.test.web.servlet.request.RequestPostProcessor;
import tools.jackson.databind.JsonNode;
import vn.mathlab.ApiIntegrationTest;

/**
 * Giáo viên tạo tài khoản cho cả lớp (học sinh không cần email), học sinh đăng nhập bằng
 * tên đăng nhập, giáo viên cấp lại mật khẩu khi em quên.
 */
class StudentAccountsIT extends ApiIntegrationTest {

	private RequestPostProcessor teacher;
	private JsonNode classroom;
	private String code;

	@BeforeEach
	void setUp() throws Exception {
		teacher = account("TEACHER", "Cô Lan");
		classroom = send(post("/api/classrooms"), teacher, "{\"name\":\"7A1\",\"grade\":7}");
		code = classroom.get("joinCode").asString().toLowerCase();
	}

	private String studentsUrl() {
		return "/api/classrooms/" + classroom.get("id").asString() + "/students";
	}

	private JsonNode createStudents(String namesJson) throws Exception {
		return send(post(studentsUrl()), teacher, "{\"names\":" + namesJson + "}");
	}

	private ResultActions login(String body) throws Exception {
		return mockMvc.perform(post("/api/auth/login").contentType(MediaType.APPLICATION_JSON).content(body));
	}

	private JsonNode loginOk(String login, String password) throws Exception {
		String response = login("{\"login\":\"%s\",\"password\":\"%s\"}".formatted(login, password))
				.andExpect(status().isOk())
				.andReturn().getResponse().getContentAsString(StandardCharsets.UTF_8);
		return MAPPER.readTree(response);
	}

	@Test
	void taoTaiKhoanChoCaLopVaXepVaoLop() throws Exception {
		JsonNode created = createStudents("[\"Nguyễn Minh Khôi\", \"  \", \"Trần Khôi\", \"Lê Thu Hà\"]");

		assertThat(created).hasSize(3);
		assertThat(created.get(0).get("fullName").asString()).isEqualTo("Nguyễn Minh Khôi");
		assertThat(created.get(0).get("username").asString()).isEqualTo("khoi." + code);
		// Hai em trùng tên gọi: em sau được đánh số, không bị từ chối.
		assertThat(created.get(1).get("username").asString()).isEqualTo("khoi2." + code);
		assertThat(created.get(2).get("username").asString()).isEqualTo("ha." + code);
		for (JsonNode each : created) {
			// Đủ dài để khó đoán, bỏ các ký tự dễ đọc nhầm như 0/O, 1/l.
			assertThat(each.get("password").asString()).matches("[a-hjkmnp-z2-9]{8}");
		}

		mockMvc.perform(get(studentsUrl()).with(teacher))
				.andExpect(jsonPath("$.length()").value(3))
				.andExpect(jsonPath("$[0].username").exists());
	}

	@Test
	void hocSinhDangNhapBangTenDangNhapKhongCanEmail() throws Exception {
		JsonNode khoi = createStudents("[\"Nguyễn Minh Khôi\"]").get(0);
		String password = khoi.get("password").asString();

		JsonNode session = loginOk("  KHOI." + code.toUpperCase() + " ", password);
		assertThat(session.get("user").get("username").asString()).isEqualTo("khoi." + code);
		assertThat(session.get("user").get("role").asString()).isEqualTo("STUDENT");
		assertThat(session.get("user").path("email").asString(null)).isNull();

		// Đã ở sẵn trong lớp, không phải gõ mã lớp.
		mockMvc.perform(get("/api/classrooms")
						.header("Authorization", "Bearer " + session.get("accessToken").asString()))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$[0].name").value("7A1"));

		login("{\"login\":\"khoi." + code + "\",\"password\":\"sai-mat-khau\"}")
				.andExpect(status().isUnauthorized());
	}

	@Test
	void capLaiMatKhauThiMatKhauCuVaPhienCuHetHieuLuc() throws Exception {
		JsonNode khoi = createStudents("[\"Nguyễn Minh Khôi\"]").get(0);
		String oldPassword = khoi.get("password").asString();
		String refreshToken = loginOk("khoi." + code, oldPassword).get("refreshToken").asString();

		JsonNode reset = send(post(studentsUrl() + "/" + khoi.get("id").asString() + "/password"), teacher, null);
		String newPassword = reset.get("password").asString();
		assertThat(newPassword).matches("[a-hjkmnp-z2-9]{8}").isNotEqualTo(oldPassword);

		login("{\"login\":\"khoi." + code + "\",\"password\":\"" + oldPassword + "\"}")
				.andExpect(status().isUnauthorized());
		loginOk("khoi." + code, newPassword);
		// Máy đang đăng nhập bằng mật khẩu cũ (ví dụ máy ở nhà) bị đăng xuất.
		mockMvc.perform(post("/api/auth/refresh").contentType(MediaType.APPLICATION_JSON)
						.content("{\"refreshToken\":\"" + refreshToken + "\"}"))
				.andExpect(status().isUnauthorized());
	}

	@Test
	void khongCapLaiDuocTaiKhoanKhongDoMinhTao() throws Exception {
		JsonNode khoi = createStudents("[\"Nguyễn Minh Khôi\"]").get(0);
		String resetKhoi = studentsUrl() + "/" + khoi.get("id").asString() + "/password";

		// Giáo viên lớp khác.
		mockMvc.perform(post(resetKhoi).with(account("TEACHER"))).andExpect(status().isForbidden());

		// Em tự đăng ký bằng email rồi vào lớp: tài khoản của em, giáo viên không chiếm được.
		RequestPostProcessor selfRegistered = account("STUDENT", "Lê Bình");
		send(post("/api/classrooms/join"), selfRegistered, "{\"joinCode\":\"" + code + "\"}");
		JsonNode students = send(get(studentsUrl()), teacher, null);
		String binhId = null;
		for (JsonNode each : students) {
			if (each.get("fullName").asString().equals("Lê Bình")) {
				binhId = each.get("id").asString();
			}
		}
		mockMvc.perform(post(studentsUrl() + "/" + binhId + "/password").with(teacher))
				.andExpect(status().isForbidden());

		// Học sinh không thuộc lớp này.
		mockMvc.perform(post(studentsUrl() + "/" + UUID.randomUUID() + "/password").with(teacher))
				.andExpect(status().isNotFound());

		// Học sinh không tự gọi được.
		mockMvc.perform(post(studentsUrl()).with(account("STUDENT"))
						.contentType(MediaType.APPLICATION_JSON).content("{\"names\":[\"A\"]}"))
				.andExpect(status().isForbidden());
	}

	@Test
	void tuChoiDanhSachRongHoacQuaDai() throws Exception {
		mockMvc.perform(post(studentsUrl()).with(teacher).contentType(MediaType.APPLICATION_JSON)
						.content("{\"names\":[\" \"]}"))
				.andExpect(status().isBadRequest());
		String tooMany = "[" + "\"An\",".repeat(60) + "\"An\"]";
		mockMvc.perform(post(studentsUrl()).with(teacher).contentType(MediaType.APPLICATION_JSON)
						.content("{\"names\":" + tooMany + "}"))
				.andExpect(status().isBadRequest());
	}

	@Test
	void dangNhapBangEmailVanChayNhuCu() throws Exception {
		mockMvc.perform(post("/api/auth/register").contentType(MediaType.APPLICATION_JSON).content("""
				{"email":"an@truong.vn","password":"matkhau-du-dai","fullName":"Phạm An","role":"STUDENT"}"""))
				.andExpect(status().is2xxSuccessful());

		loginOk("An@Truong.vn", "matkhau-du-dai");
		// Kịch bản trình diễn cũ vẫn gửi trường "email".
		login("{\"email\":\"an@truong.vn\",\"password\":\"matkhau-du-dai\"}").andExpect(status().isOk());
	}
}
