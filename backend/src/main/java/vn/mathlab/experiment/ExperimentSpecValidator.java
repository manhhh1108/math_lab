package vn.mathlab.experiment;

import com.networknt.schema.Error;
import com.networknt.schema.Schema;
import com.networknt.schema.SchemaRegistry;
import com.networknt.schema.SpecificationVersion;
import java.io.IOException;
import java.io.InputStream;
import java.util.ArrayList;
import java.util.Collections;
import java.util.Comparator;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.OptionalInt;
import java.util.regex.Matcher;
import java.util.regex.Pattern;
import java.util.stream.Collectors;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.io.ResourceLoader;
import org.springframework.stereotype.Component;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.json.JsonMapper;
import vn.mathlab.common.ApiException;
import vn.mathlab.common.FieldError;

/**
 * Chặn mọi {@code ExperimentSpec} sai cấu trúc trước khi ghi vào cột
 * {@code JSONB} của PostgreSQL (ADR-0001 §2.2).
 *
 * <p>Điểm cốt lõi: schema dùng ở đây <strong>không phải viết tay</strong> mà là
 * file {@code contracts/experiment-spec.schema.json} sinh tự động từ định nghĩa
 * Zod của Frontend. Frontend đổi cấu trúc mà quên chạy lại
 * {@code npm run contracts:build} thì test ở đây gãy ngay, chứ không để lọt
 * thành dữ liệu hỏng trong cơ sở dữ liệu.
 */
@Component
public class ExperimentSpecValidator {

	/** Dịch từ khoá JSON Schema sang câu nhắc tiếng Việt cho giáo viên. */
	private static final Map<String, String> KEYWORD_MESSAGES = Map.ofEntries(
			Map.entry("required", "Thiếu trường bắt buộc."),
			Map.entry("type", "Sai kiểu dữ liệu."),
			Map.entry("enum", "Giá trị không nằm trong danh sách cho phép."),
			Map.entry("const", "Giá trị phải đúng bằng hằng số đã quy định."),
			Map.entry("pattern", "Giá trị không đúng định dạng quy định."),
			Map.entry("minimum", "Giá trị nhỏ hơn mức tối thiểu cho phép."),
			Map.entry("maximum", "Giá trị lớn hơn mức tối đa cho phép."),
			Map.entry("minLength", "Chuỗi quá ngắn."),
			Map.entry("maxLength", "Chuỗi quá dài."),
			Map.entry("minItems", "Danh sách có quá ít phần tử."),
			Map.entry("maxItems", "Danh sách có quá nhiều phần tử."),
			Map.entry("additionalProperties", "Có trường lạ không thuộc hợp đồng dữ liệu."),
			Map.entry("oneOf", "Không khớp với bất kỳ dạng hợp lệ nào."),
			Map.entry("anyOf", "Không khớp với bất kỳ dạng hợp lệ nào."));

	/** Bắt chỉ số nhánh trong {@code #/properties/scene/oneOf/<i>/...}. */
	private static final Pattern SCENE_BRANCH =
			Pattern.compile("/properties/scene/oneOf/(\\d+)");

	private static final JsonMapper MAPPER = JsonMapper.builder().build();

	private final Schema schema;

	/** Ánh xạ {@code engine → chỉ số nhánh oneOf} của trường {@code scene}. */
	private final Map<String, Integer> sceneBranchByEngine;

	ExperimentSpecValidator(ResourceLoader resourceLoader,
			@Value("${mathlab.contracts.location}") String contractsLocation) {
		JsonNode schemaNode =
				readSchema(resourceLoader, contractsLocation + "experiment-spec.schema.json");
		this.schema = SchemaRegistry.withDefaultDialect(SpecificationVersion.DRAFT_2020_12)
				.getSchema(schemaNode);
		this.sceneBranchByEngine = indexSceneBranches(schemaNode);
	}

	/**
	 * Kiểm tra một spec, ném {@link ApiException} 400 kèm danh sách lỗi theo
	 * từng trường nếu không hợp lệ.
	 *
	 * @param spec nội dung ExperimentSpec cần kiểm tra
	 */
	public void validate(JsonNode spec) {
		List<FieldError> errors = collectErrors(spec);
		if (!errors.isEmpty()) {
			throw ApiException.specInvalid(
					"Cấu trúc bài thí nghiệm không khớp hợp đồng dữ liệu ExperimentSpec.", errors);
		}
	}

	/**
	 * Dạng không ném lỗi, tiện cho màn hình soạn bài báo lỗi theo thời gian thực.
	 *
	 * @param spec nội dung ExperimentSpec cần kiểm tra
	 * @return danh sách lỗi theo từng trường, rỗng nếu spec hợp lệ
	 */
	public List<FieldError> collectErrors(JsonNode spec) {
		String engine = spec.path("scene").path("engine").asString("");
		Integer branch = sceneBranchByEngine.get(engine);

		List<FieldError> errors = schema.validate(spec).stream()
				.filter(error -> keepForEngine(error, branch))
				.map(ExperimentSpecValidator::toFieldError)
				.distinct()
				.sorted(Comparator.comparing(FieldError::field).thenComparing(FieldError::message))
				.collect(Collectors.toCollection(ArrayList::new));

		if (branch == null) {
			// Engine không nhận ra thì mọi lỗi nhánh đều đã bị lọc bỏ, nên phải
			// tự nêu lỗi gốc — nếu không danh sách sẽ rỗng và spec lọt lưới.
			errors.addFirst(new FieldError("/scene/engine",
					"Trường engine phải là một trong: "
							+ String.join(", ", sceneBranchByEngine.keySet()) + "."));
		}
		return List.copyOf(errors);
	}

	/**
	 * Giữ lại lỗi của đúng nhánh engine mà người dùng khai báo.
	 *
	 * <p>Nếu không lọc, một bài {@code graph2d} thiếu trường sẽ kéo theo hàng
	 * chục lỗi vô nghĩa của bốn engine còn lại ("thiếu trial", "thiếu
	 * allowNetAnimation"…), khiến danh sách lỗi trở nên vô dụng với giáo viên.
	 */
	private static boolean keepForEngine(Error error, Integer declaredBranch) {
		OptionalInt branch = branchOf(error);
		if (branch.isEmpty()) {
			// Lỗi "oneOf" bao trùm ở /scene chỉ lặp lại điều mà lỗi nhánh cụ thể
			// đã nói rõ hơn, nên bỏ đi cho gọn.
			boolean umbrellaSceneError = "oneOf".equals(error.getKeyword())
					&& "/scene".equals(error.getInstanceLocation().toString());
			return !umbrellaSceneError;
		}
		return declaredBranch != null && branch.getAsInt() == declaredBranch;
	}

	private static OptionalInt branchOf(Error error) {
		Matcher matcher = SCENE_BRANCH.matcher(String.valueOf(error.getSchemaLocation()));
		return matcher.find() ? OptionalInt.of(Integer.parseInt(matcher.group(1)))
				: OptionalInt.empty();
	}

	private static FieldError toFieldError(Error error) {
		String path = error.getInstanceLocation().toString();
		String field = path.isEmpty() || "$".equals(path) ? "(gốc)" : path;
		String translated = KEYWORD_MESSAGES.get(error.getKeyword());
		String detail = translated == null ? error.getMessage()
				: translated + " (" + error.getMessage() + ")";
		return new FieldError(field, detail);
	}

	private static Map<String, Integer> indexSceneBranches(JsonNode schemaNode) {
		JsonNode branches = schemaNode.path("properties").path("scene").path("oneOf");
		Map<String, Integer> index = new LinkedHashMap<>();
		for (int i = 0; i < branches.size(); i++) {
			String engine = branches.get(i).path("properties").path("engine").path("const")
					.asString("");
			if (!engine.isEmpty()) {
				index.put(engine, i);
			}
		}
		if (index.isEmpty()) {
			throw new IllegalStateException(
					"JSON Schema không có nhánh oneOf nào cho trường scene — hợp đồng dữ liệu đã thay đổi?");
		}
		// Giữ thứ tự khai báo để câu nhắc liệt kê engine luôn ổn định.
		return Collections.unmodifiableMap(index);
	}

	private static JsonNode readSchema(ResourceLoader resourceLoader, String location) {
		try (InputStream input = resourceLoader.getResource(location).getInputStream()) {
			return MAPPER.readTree(input);
		}
		catch (IOException exception) {
			throw new IllegalStateException(
					"Không đọc được JSON Schema tại " + location
							+ ". Hãy chạy `npm run contracts:build` trong /frontend rồi build lại backend.",
					exception);
		}
	}
}
