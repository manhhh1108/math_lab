package vn.mathlab.submission;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import java.util.stream.Stream;
import java.util.stream.StreamSupport;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.MethodSource;
import org.springframework.core.io.ClassPathResource;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;
import vn.mathlab.common.ApiException;

class AutoGraderTests {

	private static final ObjectMapper MAPPER = new ObjectMapper();

	/** Cùng bảng với test của Frontend, nên hai bộ đọc số không thể lệch nhau. */
	static Stream<JsonNode> numericCases() throws Exception {
		JsonNode cases = MAPPER.readTree(
				new ClassPathResource("contracts/examples/numeric-answers.json").getInputStream());
		return StreamSupport.stream(cases.spliterator(), false);
	}

	@ParameterizedTest
	@MethodSource("numericCases")
	void docSoGiongFrontend(JsonNode each) {
		Double expected = each.get("value").isNull() ? null : each.get("value").asDouble();
		String unit = each.path("unit").asString(null);
		assertThat(NumericAnswers.parse(each.get("raw").asString(), unit)).isEqualTo(expected);
	}

	private static final String SPEC = """
			{"steps":{
			"predict":{"question":{"id":"p","type":"multipleChoice","prompt":"P",
				"options":[{"id":"a","label":"A"},{"id":"b","label":"B"}]%s}},
			"observe":{"prompt":"x"%s},
			"conclude":{"question":%s}}}""";

	private static final String NUMBER =
			"{\"id\":\"c\",\"type\":\"numeric\",\"prompt\":\"C\",\"unit\":\"cm\",\"expectedAnswer\":{\"value\":3.5,\"tolerance\":0.1}}";

	private static GradingResult grade(String spec, String conclude) {
		return AutoGrader.grade(MAPPER.readTree(spec), MAPPER.readTree("""
				{"predict":{"questionId":"p","value":{"type":"choice","optionId":"a"}},
				"conclude":{"questionId":"c","value":%s}}""".formatted(conclude)));
	}

	@Test
	void chapNhanSaiSoChoPhep() {
		String spec = SPEC.formatted(",\"expectedAnswer\":\"a\"", "", NUMBER);
		GradingResult right = grade(spec, "{\"type\":\"numeric\",\"raw\":\"3,6\"}");
		assertThat(right.score()).isEqualByComparingTo("10");
		assertThat(right.predictionCorrect()).isTrue();
		assertThat(right.answers().getLast().answer()).isEqualTo("3,6 cm");
		assertThat(grade(spec, "{\"type\":\"numeric\",\"raw\":\"3,7\"}").score()).isEqualByComparingTo("0");
	}

	@Test
	void goKemDonViVanDuocChamDungVaKhongLapDonVi() {
		String spec = SPEC.formatted("", "", NUMBER);
		GradingResult result = grade(spec, "{\"type\":\"numeric\",\"raw\":\"3,5 cm\"}");
		assertThat(result.score()).isEqualByComparingTo("10");
		assertThat(result.answers().getLast().answer()).isEqualTo("3,5 cm");
		assertThat(grade(spec, "{\"type\":\"numeric\",\"raw\":\"3,5 m\"}").score()).isEqualByComparingTo("0");
	}

	@Test
	void kemDapAnDeHocSinhBietDungLaGiSauKhiNop() {
		String spec = SPEC.formatted(",\"expectedAnswer\":\"b\"", "", NUMBER);
		GradingResult result = grade(spec, "{\"type\":\"numeric\",\"raw\":\"3\"}");
		// Dự đoán: nhãn của phương án đúng, không phải mã "b".
		assertThat(result.answers().getFirst().expected()).isEqualTo("B");
		// Số viết kiểu Việt Nam, kèm đơn vị.
		assertThat(result.answers().getLast().expected()).isEqualTo("3,5 cm");
	}

	@Test
	void cauKhongChamTuDongThiKhongCoDapAn() {
		String spec = SPEC.formatted("", "", "{\"id\":\"c\",\"type\":\"text\",\"prompt\":\"C\",\"maxLength\":50}");
		GradingResult result = grade(spec, "{\"type\":\"text\",\"text\":\"vì sao\"}");
		assertThat(result.answers()).allSatisfy(answer -> assertThat(answer.expected()).isNull());
	}

	@Test
	void cauKhongCoDapAnThiKhongTinhDiem() {
		String spec = SPEC.formatted("", "", "{\"id\":\"c\",\"type\":\"numeric\",\"prompt\":\"C\"}");
		GradingResult result = grade(spec, "{\"type\":\"numeric\",\"raw\":\"1\"}");
		assertThat(result.score()).isNull();
		assertThat(result.predictionCorrect()).isNull();
	}

	@Test
	void tuChoiTraLoiSaiCauHoacSaiKieu() {
		String spec = SPEC.formatted("", "", NUMBER);
		assertThatThrownBy(() -> grade(spec, "{\"type\":\"text\",\"text\":\"1\"}"))
				.isInstanceOf(ApiException.class);
		String missing = SPEC.formatted("", ",\"question\":" + NUMBER, NUMBER);
		assertThatThrownBy(() -> grade(missing, "{\"type\":\"numeric\",\"raw\":\"1\"}"))
				.isInstanceOf(ApiException.class);
	}
}
