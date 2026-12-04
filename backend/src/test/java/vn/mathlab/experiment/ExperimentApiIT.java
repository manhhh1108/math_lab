package vn.mathlab.experiment;

import static org.assertj.core.api.Assertions.assertThat;
import static org.hamcrest.Matchers.contains;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.util.List;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.data.redis.core.StringRedisTemplate;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.request.RequestPostProcessor;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.node.ObjectNode;
import vn.mathlab.ApiIntegrationTest;

/** Toàn bộ API quản lý bài, chạy qua chuỗi bảo mật thật và PostgreSQL thật. */
class ExperimentApiIT extends ApiIntegrationTest {

	@Autowired
	private StringRedisTemplate redis;

	private RequestPostProcessor owner;
	private RequestPostProcessor otherTeacher;
	private RequestPostProcessor student;

	@BeforeEach
	void setUp() {
		owner = account("TEACHER");
		otherTeacher = account("TEACHER");
		student = account("STUDENT");
	}

	private static String body(String title, String visibility, Long version) throws Exception {
		ObjectNode spec = (ObjectNode) example("midline-spec.json");
		spec.put("title", title);
		ObjectNode body = MAPPER.createObjectNode();
		body.set("spec", spec);
		body.put("visibility", visibility);
		if (version != null) {
			body.put("version", version);
		}
		return body.toString();
	}

	private JsonNode create(String title, String visibility) throws Exception {
		return send(post("/api/experiments"), owner, body(title, visibility, null));
	}

	private static String url(JsonNode experiment) {
		return "/api/experiments/" + experiment.get("id").asString();
	}

	@Test
	void taoBaiRoiDocLaiNguyenVen() throws Exception {
		JsonNode created = create("Bài của tôi", "PRIVATE");

		JsonNode read = send(get(url(created)), owner, null);

		assertThat(read.get("title").asString()).isEqualTo("Bài của tôi");
		assertThat(read.get("engine").asString()).isEqualTo("geometry2d");
		assertThat(read.get("versionNumber").asInt()).isEqualTo(1);
		assertThat(read.get("canEdit").asBoolean()).isTrue();
		assertThat(read.at("/spec/scene")).isEqualTo(example("midline-spec.json").get("scene"));
	}

	@Test
	void docLanHaiLayTuRedisNhungVanKiemTraQuyen() throws Exception {
		JsonNode created = create("Công khai", "PUBLIC");
		send(get(url(created)), student, null);
		String key = redis.keys("mathlab:version:*").stream()
				.filter(each -> each.endsWith(versionId(created))).findFirst().orElseThrow();
		// Sửa thẳng trong Redis để phân biệt được dữ liệu đến từ đâu.
		redis.opsForValue().set(key, redis.opsForValue().get(key).replace("\"number\":1", "\"number\":99"));

		assertThat(send(get(url(created)), student, null).get("versionNumber").asInt()).isEqualTo(99);

		jdbc.update("UPDATE experiments SET visibility = 'PRIVATE'");
		mockMvc.perform(get(url(created)).with(student)).andExpect(status().isNotFound());
	}

	private String versionId(JsonNode experiment) {
		return jdbc.queryForObject("SELECT current_version_id::text FROM experiments WHERE id = ?::uuid",
				String.class, experiment.get("id").asString());
	}

	@Test
	void hocSinhKhongDuocTaoBai() throws Exception {
		mockMvc.perform(post("/api/experiments").with(student)
				.contentType(MediaType.APPLICATION_JSON).content(body("x", "PRIVATE", null)))
				.andExpect(status().isForbidden());
	}

	@Test
	void specSaiBiChanTruocKhiGhi() throws Exception {
		mockMvc.perform(post("/api/experiments").with(owner)
				.contentType(MediaType.APPLICATION_JSON).content("{\"spec\":{\"title\":\"x\"}}"))
				.andExpect(status().isBadRequest())
				.andExpect(jsonPath("$.errors").isNotEmpty());
		assertThat(jdbc.queryForObject("SELECT count(*) FROM experiments", Integer.class)).isZero();
	}

	@Test
	void baiRiengTuVoHinhVoiNguoiKhac() throws Exception {
		JsonNode created = create("Riêng tư", "PRIVATE");

		mockMvc.perform(get(url(created)).with(otherTeacher)).andExpect(status().isNotFound());
		mockMvc.perform(post(url(created) + "/fork").with(otherTeacher))
				.andExpect(status().isNotFound());
	}

	@Test
	void giaoVienKhacKhongSuaXoaHayChiaSeDuocBaiCuaToi() throws Exception {
		JsonNode created = create("Công khai", "PUBLIC");
		long version = created.get("version").asLong();

		mockMvc.perform(put(url(created)).with(otherTeacher)
				.contentType(MediaType.APPLICATION_JSON).content(body("Chiếm bài", "PUBLIC", version)))
				.andExpect(status().isForbidden());
		mockMvc.perform(delete(url(created)).with(otherTeacher)).andExpect(status().isForbidden());
		mockMvc.perform(post(url(created) + "/share-links").with(otherTeacher)
				.contentType(MediaType.APPLICATION_JSON).content("{}"))
				.andExpect(status().isForbidden());
		mockMvc.perform(get(url(created) + "/versions").with(otherTeacher))
				.andExpect(status().isForbidden());
	}

	@Test
	void hocSinhXemBaiCongKhaiNhungKhongThayDapAn() throws Exception {
		JsonNode created = create("Công khai", "PUBLIC");

		JsonNode seen = send(get(url(created)), student, null);

		assertThat(seen.toString()).doesNotContain("expectedAnswer");
		assertThat(send(get(url(created)), otherTeacher, null).toString()).contains("expectedAnswer");
	}

	@Test
	void haiTabCungSuaThiTabSauNhan409() throws Exception {
		JsonNode created = create("Bản đầu", "PRIVATE");
		long version = created.get("version").asLong();
		send(put(url(created)), owner, body("Tab A", "PRIVATE", version));

		mockMvc.perform(put(url(created)).with(owner)
				.contentType(MediaType.APPLICATION_JSON).content(body("Tab B", "PRIVATE", version)))
				.andExpect(status().isConflict())
				.andExpect(jsonPath("$.type").value("https://mathlab.vn/errors/conflict"));

		assertThat(send(get(url(created)), owner, null).get("title").asString()).isEqualTo("Tab A");
	}

	@Test
	void haiYeuCauDungCungLucThiChiMotCaiThanhCong() throws Exception {
		JsonNode created = create("Bản đầu", "PRIVATE");
		long version = created.get("version").asLong();

		List<Integer> statuses = atTheSameTime(4, () -> mockMvc.perform(put(url(created)).with(owner)
				.contentType(MediaType.APPLICATION_JSON).content(body("Đua", "PRIVATE", version)))
				.andReturn().getResponse().getStatus());

		assertThat(statuses).containsExactly(200, 409, 409, 409);
	}

	@Test
	void khoiPhucTaoPhienBanMoiChuKhongXoaLichSu() throws Exception {
		JsonNode v1 = create("Bản 1", "PRIVATE");
		JsonNode v2 = send(put(url(v1)), owner, body("Bản 2", "PRIVATE", v1.get("version").asLong()));

		JsonNode restored = send(post(url(v1) + "/versions/1/restore"), owner,
				"{\"version\":" + v2.get("version") + "}");

		assertThat(restored.get("title").asString()).isEqualTo("Bản 1");
		assertThat(restored.get("versionNumber").asInt()).isEqualTo(3);
		mockMvc.perform(get(url(v1) + "/versions").with(owner))
				.andExpect(jsonPath("$[*].versionNumber", contains(3, 2, 1)));
	}

	@Test
	void chiDoiCheDoHienThiThiKhongSinhPhienBanMoi() throws Exception {
		JsonNode created = create("Bài", "PRIVATE");

		JsonNode updated = send(put(url(created)), owner,
				body("Bài", "PUBLIC", created.get("version").asLong()));

		assertThat(updated.get("visibility").asString()).isEqualTo("PUBLIC");
		assertThat(updated.get("versionNumber").asInt()).isEqualTo(1);
		assertThat(updated.get("version").asLong()).isGreaterThan(created.get("version").asLong());
	}

	@Test
	void forkTaoBanRiengGhiNguonGoc() throws Exception {
		JsonNode original = create("Gốc", "PUBLIC");

		JsonNode fork = send(post(url(original) + "/fork"), otherTeacher, null);

		assertThat(fork.get("id")).isNotEqualTo(original.get("id"));
		assertThat(fork.get("forkedFromId")).isEqualTo(original.get("id"));
		assertThat(fork.get("visibility").asString()).isEqualTo("PRIVATE");
		assertThat(fork.get("canEdit").asBoolean()).isTrue();
		mockMvc.perform(post(url(original) + "/fork").with(student)).andExpect(status().isForbidden());
	}

	@Test
	void thuVienLocVaPhanTrang() throws Exception {
		create("Tam giác A", "PUBLIC");
		create("TAM GIÁC B", "PUBLIC");
		create("100% chính xác", "PUBLIC");
		create("Tam giác riêng", "PRIVATE");
		create("Tam giác ẩn", "UNLISTED");

		mockMvc.perform(get("/api/experiments").with(student).param("q", "tam GIÁC").param("size", "1"))
				.andExpect(jsonPath("$.totalItems").value(2))
				.andExpect(jsonPath("$.totalPages").value(2))
				.andExpect(jsonPath("$.items.length()").value(1));
		mockMvc.perform(get("/api/experiments").with(student).param("q", "%"))
				.andExpect(jsonPath("$.totalItems").value(1));
		mockMvc.perform(get("/api/experiments").with(student).param("grade", "9"))
				.andExpect(jsonPath("$.totalItems").value(0));
		mockMvc.perform(get("/api/experiments").with(student).param("engine", "geometry2d"))
				.andExpect(jsonPath("$.totalItems").value(3));
		mockMvc.perform(get("/api/experiments").with(owner).param("scope", "MINE"))
				.andExpect(jsonPath("$.totalItems").value(5));
	}

	@Test
	void linkChiaSeMoKhongCanDangNhapVaKhongLoDapAn() throws Exception {
		JsonNode created = create("Riêng tư", "PRIVATE");
		String token = send(post(url(created) + "/share-links"), owner, "{\"expiresInDays\":7}")
				.get("token").asString();

		String shared = mockMvc.perform(get("/api/share/" + token))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.canEdit").value(false))
				.andReturn().getResponse().getContentAsString();
		assertThat(shared).doesNotContain("expectedAnswer");
	}

	@Test
	void linkHetHanHoacBiThuHoiThiKhongMoDuoc() throws Exception {
		JsonNode created = create("Riêng tư", "PRIVATE");
		String expired = send(post(url(created) + "/share-links"), owner, "{}").get("token").asString();
		jdbc.update("UPDATE share_links SET expires_at = now() - interval '1 minute'");
		mockMvc.perform(get("/api/share/" + expired)).andExpect(status().isNotFound());

		String revoked = send(post(url(created) + "/share-links"), owner, "{}").get("token").asString();
		mockMvc.perform(get("/api/share/" + revoked)).andExpect(status().isOk());
		send(delete(url(created) + "/share-links"), owner, null);
		mockMvc.perform(get("/api/share/" + revoked)).andExpect(status().isNotFound());
	}

	@Test
	void xoaBaiXoaLuonPhienBanNhungGiuBanFork() throws Exception {
		JsonNode original = create("Gốc", "PUBLIC");
		JsonNode fork = send(post(url(original) + "/fork"), otherTeacher, null);

		send(delete(url(original)), owner, null);

		mockMvc.perform(get(url(original)).with(otherTeacher)).andExpect(status().isNotFound());
		assertThat(send(get(url(fork)), otherTeacher, null).get("forkedFromId")).isNull();
	}

	@Test
	void idSaiDinhDangLaLoi400() throws Exception {
		mockMvc.perform(get("/api/experiments/khong-phai-uuid").with(owner))
				.andExpect(status().isBadRequest());
	}
}
