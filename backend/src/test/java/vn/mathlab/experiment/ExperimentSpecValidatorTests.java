package vn.mathlab.experiment;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import java.io.IOException;
import java.io.InputStream;
import java.util.List;
import java.util.stream.Stream;
import org.junit.jupiter.api.BeforeAll;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.MethodSource;
import org.springframework.core.io.DefaultResourceLoader;
import org.springframework.core.io.Resource;
import org.springframework.core.io.support.PathMatchingResourcePatternResolver;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;
import tools.jackson.databind.node.ObjectNode;
import vn.mathlab.common.ApiException;
import vn.mathlab.common.FieldError;

/**
 * Kiểm chứng vòng khép kín của hợp đồng dữ liệu: bài mẫu do Frontend sinh ra
 * phải được chính JSON Schema trong {@code /contracts} chấp nhận ở Backend.
 */
class ExperimentSpecValidatorTests {

	private static final ObjectMapper MAPPER = new ObjectMapper();

	private static ExperimentSpecValidator validator;

	@BeforeAll
	static void setUp() {
		validator = new ExperimentSpecValidator(new DefaultResourceLoader(), "classpath:contracts/");
	}

	/**
	 * Bài mẫu hàm số bậc nhất — chính là file do {@code npm run contracts:build}
	 * của Frontend sinh ra, nên test này gãy ngay nếu hai bên lệch hợp đồng.
	 */
	private static ObjectNode doc(String tenFile) throws IOException {
		try (InputStream input = ExperimentSpecValidatorTests.class
				.getResourceAsStream("/contracts/examples/" + tenFile)) {
			return (ObjectNode) MAPPER.readTree(input);
		}
	}

	private static ObjectNode baiMau() throws IOException {
		return doc("linear-function-spec.json");
	}

	/**
	 * Quét <strong>toàn bộ</strong> bài mẫu do {@code npm run contracts:build} của
	 * Frontend sinh ra, thay vì liệt kê tay.
	 *
	 * <p>Danh sách cứng trước đây chỉ kiểm ba bài và đã lạc hậu ngay khi các giai
	 * đoạn sau thêm bài mới: hơn mười bài mẫu chưa từng được Backend kiểm lần nào.
	 * Quét thư mục thì thêm bài mới là tự động được bảo vệ.
	 */
	static Stream<Resource> baiMauCuaFrontend() throws IOException {
		Resource[] found = new PathMatchingResourcePatternResolver()
				.getResources("classpath:contracts/examples/*-spec.json");
		assertThat(found)
				.describedAs("Không tìm thấy bài mẫu nào — Maven đã chép /contracts vào classpath chưa?")
				.isNotEmpty();
		return Stream.of(found);
	}

	@ParameterizedTest(name = "{0}")
	@MethodSource("baiMauCuaFrontend")
	void chapNhanMoiBaiMauCuaFrontend(Resource baiMau) throws IOException {
		try (InputStream input = baiMau.getInputStream()) {
			assertThat(validator.collectErrors(MAPPER.readTree(input))).isEmpty();
		}
	}

	@Test
	void tuChoiKhiThieuTruongBatBuoc() throws IOException {
		ObjectNode spec = baiMau();
		spec.remove("title");

		List<FieldError> errors = validator.collectErrors(spec);

		assertThat(errors).isNotEmpty();
		assertThat(errors).anySatisfy(error -> assertThat(error.message())
				.contains("Thiếu trường bắt buộc"));
	}

	@Test
	void tuChoiEngineLa() throws IOException {
		ObjectNode spec = baiMau();
		((ObjectNode) spec.get("scene")).put("engine", "quantum");

		assertThatThrownBy(() -> validator.validate(spec))
				.isInstanceOf(ApiException.class)
				.hasMessageContaining("ExperimentSpec");
	}

	@Test
	void tuChoiTruongLaKhongThuocHopDong() throws IOException {
		ObjectNode spec = baiMau();
		spec.put("truongLa", "giá trị bất kỳ");

		List<FieldError> errors = validator.collectErrors(spec);

		assertThat(errors).anySatisfy(error -> assertThat(error.message())
				.contains("trường lạ"));
	}

	@Test
	void tuChoiKhoiLopNgoaiTHCS() throws IOException {
		ObjectNode spec = baiMau();
		spec.put("grade", 12);

		assertThat(validator.collectErrors(spec)).isNotEmpty();
	}

	@Test
	void chiBaoLoiCuaDungEngineDaKhaiBao() throws IOException {
		ObjectNode spec = baiMau();
		// Bài graph2d thiếu hẳn trường functions.
		((ObjectNode) spec.get("scene")).remove("functions");

		List<FieldError> errors = validator.collectErrors(spec);

		assertThat(errors).isNotEmpty();
		assertThat(errors).anySatisfy(
				error -> assertThat(error.message()).contains("functions"));
		// Không được lôi lỗi của bốn engine còn lại vào làm nhiễu danh sách.
		assertThat(errors).noneSatisfy(error -> assertThat(error.message())
				.containsAnyOf("trial", "allowNetAnimation", "construction", "dataset"));
	}

	@Test
	void engineLaThiNoiThangDanhSachEngineHopLe() throws IOException {
		ObjectNode spec = baiMau();
		((ObjectNode) spec.get("scene")).put("engine", "quantum");

		List<FieldError> errors = validator.collectErrors(spec);

		assertThat(errors.getFirst().field()).isEqualTo("/scene/engine");
		assertThat(errors.getFirst().message())
				.contains("graph2d")
				.contains("probability");
	}

	@Test
	void baoLoiRoRangKhiThieuFileHopDong() {
		assertThatThrownBy(() -> new ExperimentSpecValidator(new DefaultResourceLoader(),
				"classpath:khong-ton-tai/"))
				.isInstanceOf(IllegalStateException.class)
				.hasMessageContaining("contracts:build");
	}

	@Test
	void loiDuocGanDungVaoDuongDanTruongSai() throws IOException {
		ObjectNode spec = baiMau();
		JsonNode scene = spec.get("scene");
		((ObjectNode) scene).put("showGrid", "không phải boolean");

		List<FieldError> errors = validator.collectErrors(spec);

		assertThat(errors).anySatisfy(error -> assertThat(error.field())
				.contains("showGrid"));
	}
}
