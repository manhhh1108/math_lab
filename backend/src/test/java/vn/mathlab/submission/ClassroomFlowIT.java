package vn.mathlab.submission;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.ResultActions;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;
import org.springframework.test.web.servlet.request.RequestPostProcessor;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.node.ObjectNode;
import vn.mathlab.ApiIntegrationTest;

/** Tạo lớp → vào lớp → giao bài → nộp bài → chấm điểm. */
class ClassroomFlowIT extends ApiIntegrationTest {

	private RequestPostProcessor teacher;
	private RequestPostProcessor otherTeacher;
	private RequestPostProcessor student;
	private RequestPostProcessor outsider;
	private JsonNode classroom;

	@BeforeEach
	void setUp() throws Exception {
		teacher = account("TEACHER", "Cô Lan");
		otherTeacher = account("TEACHER", "Thầy Nam");
		student = account("STUDENT", "Trần Minh Anh");
		outsider = account("STUDENT", "Lê Bình");
		classroom = send(post("/api/classrooms"), teacher, "{\"name\":\"7A1\",\"grade\":7}");
		join(student);
	}

	private void join(RequestPostProcessor who) throws Exception {
		String code = classroom.get("joinCode").asString();
		send(post("/api/classrooms/join"), who, "{\"joinCode\":\" " + code.toLowerCase() + " \"}");
	}

	private static String id(JsonNode node) {
		return node.get("id").asString();
	}

	private ResultActions perform(MockHttpServletRequestBuilder request, RequestPostProcessor who,
			String json) throws Exception {
		return mockMvc.perform(request.with(who).contentType(MediaType.APPLICATION_JSON).content(json));
	}

	private JsonNode createExperiment(String example) throws Exception {
		ObjectNode body = MAPPER.createObjectNode();
		body.set("spec", example(example));
		return send(post("/api/experiments"), teacher, body.toString());
	}

	private String assignmentBody(JsonNode experiment, String dueAt) {
		ObjectNode body = MAPPER.createObjectNode();
		body.put("classroomId", id(classroom));
		body.put("experimentId", id(experiment));
		body.put("dueAt", dueAt);
		return body.toString();
	}

	private JsonNode assign(String example) throws Exception {
		return send(post("/api/assignments"), teacher, assignmentBody(createExperiment(example), null));
	}

	/** Bài làm cho cube-scaling-spec: dự đoán {@code x8}, quan sát 4, kết luận 27 là đúng hết. */
	private static String cubeAnswers(JsonNode assignment, String predict, String observe, String conclude) {
		return """
				{"assignmentId":"%s","payload":{"schemaVersion":1,
				"predict":{"questionId":"predictVolume","value":{"type":"choice","optionId":"%s"}},
				"experiment":{"interactionCount":2,"parametersTouched":["edge","unfold"],
				"parameterRanges":{},"finalParameters":{},"durationMs":1000},
				"observe":{"questionId":"observeArea","value":{"type":"numeric","raw":"%s"}},
				"conclude":{"questionId":"concludeVolume","value":{"type":"numeric","raw":"%s"}}}}
				""".formatted(id(assignment), predict, observe, conclude);
	}

	@Test
	void hocSinhVaoLopBangMaVaGiaoVienThayDanhSach() throws Exception {
		join(student); // Bấm hai lần vẫn chỉ có một chỗ trong lớp.

		mockMvc.perform(get("/api/classrooms").with(teacher))
				.andExpect(jsonPath("$[0].studentCount").value(1))
				.andExpect(jsonPath("$[0].joinCode").exists());
		mockMvc.perform(get("/api/classrooms").with(student))
				.andExpect(jsonPath("$[0].name").value("7A1"))
				.andExpect(jsonPath("$[0].joinCode").doesNotExist());
		mockMvc.perform(get("/api/classrooms").with(outsider))
				.andExpect(jsonPath("$").isEmpty());
		mockMvc.perform(get("/api/classrooms/" + id(classroom) + "/students").with(teacher))
				.andExpect(jsonPath("$[0].fullName").value("Trần Minh Anh"));
	}

	@Test
	void danhSachLopXepTheoTenKieuVietNam() throws Exception {
		join(outsider);
		join(account("STUDENT", "Nguyễn Văn Ánh"));
		mockMvc.perform(get("/api/classrooms/" + id(classroom) + "/students").with(teacher))
				.andExpect(jsonPath("$[0].fullName").value("Trần Minh Anh"))
				.andExpect(jsonPath("$[1].fullName").value("Nguyễn Văn Ánh"))
				.andExpect(jsonPath("$[2].fullName").value("Lê Bình"));
	}

	@Test
	void chiGiaoVienTaoLopVaMaSaiThiBaoLoi() throws Exception {
		perform(post("/api/classrooms"), student, "{\"name\":\"X\",\"grade\":7}")
				.andExpect(status().isForbidden());
		perform(post("/api/classrooms/join"), outsider, "{\"joinCode\":\"KHONG1\"}")
				.andExpect(status().isNotFound());
	}

	@Test
	void nguoiNgoaiLopKhongXemDuocGi() throws Exception {
		JsonNode assignment = assign("cube-scaling-spec.json");
		for (RequestPostProcessor who : new RequestPostProcessor[] { outsider, otherTeacher }) {
			mockMvc.perform(get("/api/assignments/" + id(assignment)).with(who))
					.andExpect(status().isNotFound());
			mockMvc.perform(get("/api/assignments").param("classroomId", id(classroom)).with(who))
					.andExpect(status().isForbidden());
			mockMvc.perform(get("/api/classrooms/" + id(classroom) + "/students").with(who))
					.andExpect(status().isForbidden());
			mockMvc.perform(get("/api/submissions").param("assignmentId", id(assignment)).with(who))
					.andExpect(status().isForbidden());
		}
		perform(post("/api/submissions"), outsider, cubeAnswers(assignment, "x8", "4", "27"))
				.andExpect(status().isNotFound());
		perform(post("/api/assignments"), otherTeacher,
				assignmentBody(createExperiment("cube-scaling-spec.json"), null))
				.andExpect(status().isForbidden());
	}

	@Test
	void hocSinhMoDuocBaiRiengTuDaGiaoNhungKhongThayDapAn() throws Exception {
		JsonNode assignment = assign("cube-scaling-spec.json");

		JsonNode opened = send(get("/api/assignments/" + id(assignment)), student, null);

		assertThat(opened.at("/spec/scene/solid").asString()).isEqualTo("cube");
		assertThat(opened.toString()).doesNotContain("expectedAnswer");
	}

	@Test
	void giaoVienSuaBaiSauKhiGiaoThiDeCuaLopKhongDoi() throws Exception {
		JsonNode experiment = createExperiment("cube-scaling-spec.json");
		JsonNode assignment = send(post("/api/assignments"), teacher, assignmentBody(experiment, null));
		ObjectNode changed = MAPPER.createObjectNode();
		changed.set("spec", ((ObjectNode) example("cube-scaling-spec.json")).put("title", "Đề mới"));
		changed.put("version", experiment.get("version").asLong());
		send(put("/api/experiments/" + id(experiment)), teacher, changed.toString());

		JsonNode opened = send(get("/api/assignments/" + id(assignment)), student, null);

		assertThat(opened.at("/spec/title").asString()).isEqualTo("Gấp đôi cạnh hình lập phương");
	}

	@Test
	void chamTuDongVaKhongTruDiemDuDoanSai() throws Exception {
		JsonNode assignment = assign("cube-scaling-spec.json");

		JsonNode result = send(post("/api/submissions"), student, cubeAnswers(assignment, "x2", "4", "27"));

		assertThat(result.get("score").asDouble()).isEqualTo(10);
		assertThat(result.get("predictionCorrect").asBoolean()).isFalse();
		assertThat(result.get("status").asString()).isEqualTo("GRADED");
		mockMvc.perform(get("/api/submissions/mine").with(student))
				.andExpect(jsonPath("$[0].assignmentId").value(id(assignment)))
				.andExpect(jsonPath("$[0].score").value(10));
		mockMvc.perform(get("/api/submissions").param("assignmentId", id(assignment)).with(teacher))
				.andExpect(jsonPath("$[0].studentId").exists())
				.andExpect(jsonPath("$[0].answers[0].answer").value("Gấp 2 lần"))
				.andExpect(jsonPath("$[0].answers[0].correct").value(false));
	}

	@Test
	void bamNopNhieuLanCungLucChiGhiMotBai() throws Exception {
		JsonNode assignment = assign("cube-scaling-spec.json");
		String answers = cubeAnswers(assignment, "x8", "4", "9");

		assertThat(atTheSameTime(4, () -> perform(post("/api/submissions"), student, answers)
				.andReturn().getResponse().getStatus())).containsExactly(201, 409, 409, 409);

		assertThat(jdbc.queryForObject("SELECT score FROM submissions", Double.class)).isEqualTo(5);
	}

	@Test
	void hetHanThiKhongNopDuoc() throws Exception {
		JsonNode assignment = assign("cube-scaling-spec.json");
		jdbc.update("UPDATE assignments SET due_at = now() - interval '1 minute'");
		perform(post("/api/submissions"), student, cubeAnswers(assignment, "x8", "4", "27"))
				.andExpect(status().isConflict());
		perform(post("/api/assignments"), teacher,
				assignmentBody(createExperiment("cube-scaling-spec.json"), "2020-01-01T00:00:00Z"))
				.andExpect(status().isBadRequest());
	}

	@Test
	void baiLamSaiCauTrucBiTuChoi() throws Exception {
		JsonNode assignment = assign("cube-scaling-spec.json");
		perform(post("/api/submissions"), student,
				"{\"assignmentId\":\"" + id(assignment) + "\",\"payload\":{\"schemaVersion\":1}}")
				.andExpect(status().isBadRequest());
		perform(post("/api/submissions"), student, cubeAnswers(assignment, "khongCo", "4", "27"))
				.andExpect(status().isBadRequest());
		assertThat(jdbc.queryForObject("SELECT count(*) FROM submissions", Integer.class)).isZero();
	}

	@Test
	void cauTuLuanChoGiaoVienCham() throws Exception {
		JsonNode assignment = assign("triangle-angle-sum-spec.json");
		JsonNode result = send(post("/api/submissions"), student, """
				{"assignmentId":"%s","payload":{"schemaVersion":1,
				"predict":{"questionId":"predictSum","value":{"type":"choice","optionId":"same"}},
				"experiment":{"interactionCount":3,"parametersTouched":[],"parameterRanges":{},
				"finalParameters":{},"durationMs":1},
				"observe":{"questionId":"observeSum","value":{"type":"numeric","raw":"180"}},
				"conclude":{"questionId":"concludeSum","value":{"type":"text","text":"Luôn bằng 180 độ"}}}}
				""".formatted(id(assignment)));
		assertThat(result.get("status").asString()).isEqualTo("SUBMITTED");

		String score = "/api/submissions/" + id(result) + "/score";
		perform(put(score), otherTeacher, "{\"score\":1}").andExpect(status().isForbidden());
		perform(put(score), student, "{\"score\":10}").andExpect(status().isForbidden());
		perform(put(score), teacher, "{\"score\":11}").andExpect(status().isBadRequest());
		JsonNode graded = send(put(score), teacher, "{\"score\":8.5}");

		assertThat(graded.get("score").asDouble()).isEqualTo(8.5);
		assertThat(graded.get("status").asString()).isEqualTo("GRADED");
	}

	@Test
	void thongKeCaLopTrongMotLanHoi() throws Exception {
		RequestPostProcessor third = account("STUDENT", "Phạm Chi");
		join(outsider);
		join(third);
		JsonNode assignment = assign("cube-scaling-spec.json");
		assign("midline-spec.json");
		send(post("/api/submissions"), student, cubeAnswers(assignment, "x2", "4", "27"));
		send(post("/api/submissions"), outsider, cubeAnswers(assignment, "x8", "4", "9"));

		JsonNode summaries = send(get("/api/analytics/classrooms/" + id(classroom)), teacher, null);
		JsonNode report = send(get("/api/analytics/assignments/" + id(assignment)), teacher, null);

		assertThat(summaries).hasSize(2);
		assertThat(summaries).anySatisfy(summary -> {
			assertThat(summary.get("assignmentId").asString()).isEqualTo(id(assignment));
			assertThat(summary.get("submitted").asInt()).isEqualTo(2);
			assertThat(summary.get("predicted").asInt()).isEqualTo(2);
			assertThat(summary.get("predictedRight").asInt()).isEqualTo(1);
			assertThat(summary.get("changedMind").asInt()).isEqualTo(1);
		});
		// Bài chưa ai nộp vẫn phải có mặt, với toàn số 0.
		assertThat(summaries).anySatisfy(summary -> {
			assertThat(summary.get("submitted").asInt()).isZero();
			assertThat(summary.get("changedMind").asInt()).isZero();
		});
		assertThat(report.get("missingStudentIds")).hasSize(1);
		assertThat(report.get("answers")).anySatisfy(answer -> {
			assertThat(answer.get("step").asString()).isEqualTo("observe");
			assertThat(answer.get("students").asInt()).isEqualTo(2);
			assertThat(answer.get("correct").asBoolean()).isTrue();
		});
	}

	@Test
	void thongKeChiDanhChoGiaoVienCuaLop() throws Exception {
		JsonNode assignment = assign("cube-scaling-spec.json");
		for (RequestPostProcessor who : new RequestPostProcessor[] { student, otherTeacher }) {
			mockMvc.perform(get("/api/analytics/classrooms/" + id(classroom)).with(who))
					.andExpect(status().isForbidden());
			mockMvc.perform(get("/api/analytics/assignments/" + id(assignment)).with(who))
					.andExpect(status().isForbidden());
		}
	}

	@Test
	void giaoVienThayLyDoVaNhatKyThuNghiem() throws Exception {
		JsonNode assignment = assign("cube-scaling-spec.json");
		String answers = cubeAnswers(assignment, "x2", "4", "27")
				.replace("\"optionId\":\"x2\"}", "\"optionId\":\"x2\"},\"reason\":\"Cạnh gấp đôi\"")
				.replace("\"durationMs\":1000", """
						"durationMs":1000,"trials":[{"inputs":[{"label":"Cạnh","value":"2 cm"}],
						"results":[{"label":"Thể tích","value":"8 cm³"}],"note":"Nhỏ"}]""");
		send(post("/api/submissions"), student, answers);

		JsonNode seen = send(get("/api/submissions").param("assignmentId", id(assignment)), teacher, null);

		assertThat(seen.at("/0/predictionReason").asString()).isEqualTo("Cạnh gấp đôi");
		assertThat(seen.at("/0/experiment/trials/0/results/0/value").asString()).isEqualTo("8 cm³");
	}

	@Test
	void baiDaGiaoThiKhongXoaDuocChoToiKhiHuyGiao() throws Exception {
		JsonNode experiment = createExperiment("cube-scaling-spec.json");
		JsonNode assignment = send(post("/api/assignments"), teacher, assignmentBody(experiment, null));

		mockMvc.perform(delete("/api/experiments/" + id(experiment)).with(teacher))
				.andExpect(status().isConflict());
		mockMvc.perform(delete("/api/assignments/" + id(assignment)).with(otherTeacher))
				.andExpect(status().isForbidden());
		send(delete("/api/assignments/" + id(assignment)), teacher, null);
		send(delete("/api/experiments/" + id(experiment)), teacher, null);
	}

	@Test
	void adminDuyetYeuCauGiaoVien() throws Exception {
		String body = """
				{"email":"gv@test.vn","password":"matkhau-123","fullName":"Giáo viên","role":"TEACHER",
				 "teacherCode":"ma-giao-vien-thu","school":"Trường THCS"}""";
		JsonNode registration = send(post("/api/auth/register"), outsider, body);
		assertThat(registration.at("/user/role").asString()).isEqualTo("STUDENT");
		assertThat(registration.at("/user/teacherRequest/status").asString()).isEqualTo("PENDING");
		String queue = "/api/admin/teacher-requests";
		String decision = queue + "/" + registration.at("/user/id").asString();
		perform(post(decision), teacher, "{\"approve\":true}").andExpect(status().isForbidden());
		var admin = account("ADMIN");
		assertThat(send(get(queue), admin, null).get(0).get("school").asString()).isEqualTo("Trường THCS");
		send(post(decision), admin, "{\"approve\":true}");
		perform(post(decision), admin, "{\"approve\":false,\"reason\":\"Trùng\"}").andExpect(status().isConflict());
		JsonNode login = send(post("/api/auth/login"), outsider, """
				{"login":"gv@test.vn","password":"matkhau-123"}""");
		assertThat(login.at("/user/role").asString()).isEqualTo("TEACHER");
		JsonNode another = send(post("/api/auth/register"), outsider, body.replace("gv@test", "gv2@test"));
		String second = queue + "/" + another.at("/user/id").asString();
		perform(post(second), admin, "{\"approve\":false}").andExpect(status().isBadRequest());
		send(post(second), admin, "{\"approve\":false,\"reason\":\"Chưa xác minh\"}");
		JsonNode rejected = send(post("/api/auth/login"), outsider, """
				{"login":"gv2@test.vn","password":"matkhau-123"}""");
		assertThat(rejected.at("/user/role").asString()).isEqualTo("STUDENT");
		assertThat(rejected.at("/user/teacherRequest/reason").asString()).isEqualTo("Chưa xác minh");
	}
}
