package vn.mathlab.experiment;

import static org.assertj.core.api.Assertions.assertThat;

import org.junit.jupiter.api.BeforeAll;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;
import org.springframework.core.io.ClassPathResource;
import org.springframework.core.io.DefaultResourceLoader;
import tools.jackson.databind.ObjectMapper;
import tools.jackson.databind.node.ArrayNode;
import tools.jackson.databind.node.ObjectNode;

/** Các luật liên trường mà JSON Schema không diễn tả được. */
class ExperimentSpecRulesTests {

	private static final ObjectMapper MAPPER = new ObjectMapper();

	private static ExperimentSpecValidator validator;

	@BeforeAll
	static void setUp() {
		validator = new ExperimentSpecValidator(new DefaultResourceLoader(), "classpath:contracts/");
	}

	private static ObjectNode example(String name) throws Exception {
		return (ObjectNode) MAPPER.readTree(
				new ClassPathResource("contracts/examples/" + name).getInputStream());
	}

	@ParameterizedTest
	@ValueSource(strings = { "triangle-angle-sum-spec.json", "midline-spec.json", "balance-spec.json",
			"pythagoras-spec.json", "square-of-sum-spec.json", "dice-spec.json", "misleading-chart-spec.json",
			"linear-system-spec.json", "inscribed-angle-spec.json", "sine-ratio-spec.json",
			"parallelogram-area-spec.json", "prism-net-spec.json", "pyramid-volume-spec.json",
			"cone-net-spec.json", "sphere-area-spec.json" })
	void chapNhanBaiMau(String name) throws Exception {
		assertThat(validator.collectErrors(example(name))).isEmpty();
	}

	@Test
	void tuChoiBuocDungDungDoiTuongChuaCo() throws Exception {
		ObjectNode spec = example("midline-spec.json");
		ObjectNode midpoint = (ObjectNode) spec.at("/scene/construction/4");
		((ArrayNode) midpoint.get("inputs")).set(1, MAPPER.valueToTree("Z"));

		assertThat(validator.collectErrors(spec)).singleElement().satisfies(error -> {
			assertThat(error.field()).isEqualTo("/scene/construction/4");
			assertThat(error.message()).contains("\"M\"", "\"Z\"");
		});
	}

	@Test
	void tuChoiHaiDoiTuongTrungId() throws Exception {
		ObjectNode spec = example("midline-spec.json");
		((ObjectNode) spec.at("/scene/construction/1")).put("id", "A");

		assertThat(validator.collectErrors(spec))
				.anySatisfy(error -> assertThat(error.message()).contains("\"A\" bị trùng"));
	}

	@Test
	void tuChoiCongThamChieuThamSoKhongTonTai() throws Exception {
		ObjectNode spec = example("direct-proportion-spec.json");
		((ArrayNode) spec.at("/steps/experiment/gate/keys")).add("khongCo");

		assertThat(validator.collectErrors(spec)).singleElement()
				.satisfies(error -> assertThat(error.message()).contains("\"khongCo\""));
	}

	@Test
	void tuChoiKhoaThamSoTrungNhau() throws Exception {
		ObjectNode spec = example("linear-function-spec.json");
		((ObjectNode) spec.at("/parameters/1")).put("key", "a");

		assertThat(validator.collectErrors(spec))
				.anySatisfy(error -> assertThat(error.message()).contains("\"a\" bị trùng"));
	}

	@ParameterizedTest
	@ValueSource(ints = { 1, 4 })
	void tuChoiCanVoNghiemHoacNghiemAm(int rightBoxes) throws Exception {
		ObjectNode spec = example("balance-spec.json");
		((ObjectNode) spec.at("/scene/left")).put("x", 1);
		((ObjectNode) spec.at("/scene/right")).put("x", rightBoxes);

		assertThat(validator.collectErrors(spec)).singleElement()
				.satisfies(error -> assertThat(error.message()).contains("nghiệm không âm"));
	}

	@Test
	void engineNhieuMauChiBaoLoiCuaMauDaChon() throws Exception {
		ObjectNode spec = example("balance-spec.json");
		((ObjectNode) spec.get("scene")).remove("left");
		assertThat(validator.collectErrors(spec)).singleElement()
				.satisfies(error -> assertThat(error.toString()).contains("left"));

		((ObjectNode) spec.get("scene")).put("model", "khongCo");
		assertThat(validator.collectErrors(spec)).singleElement()
				.satisfies(error -> assertThat(error.message()).contains("squareOfSum, pythagoras, balance"));
	}

	@Test
	void tuChoiKhoiThieuKichThuoc() throws Exception {
		ObjectNode spec = example("cylinder-net-spec.json");
		((ObjectNode) spec.at("/scene/dimensions")).remove("height");

		assertThat(validator.collectErrors(spec))
				.anySatisfy(error -> assertThat(error.message()).contains("\"height\""));
	}
}
