package vn.mathlab.common;

import com.networknt.schema.Error;
import com.networknt.schema.Schema;
import com.networknt.schema.SchemaRegistry;
import com.networknt.schema.SpecificationVersion;
import java.io.IOException;
import java.io.InputStream;
import java.util.List;
import java.util.Map;
import org.springframework.core.io.ResourceLoader;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.json.JsonMapper;

/** Đọc JSON Schema trong {@code /contracts} và dịch lỗi của nó sang tiếng Việt. */
public final class ContractSchema {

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

	private static final JsonMapper MAPPER = JsonMapper.builder().build();

	private final JsonNode source;
	private final Schema schema;

	public ContractSchema(ResourceLoader resourceLoader, String location) {
		try (InputStream input = resourceLoader.getResource(location).getInputStream()) {
			this.source = MAPPER.readTree(input);
		}
		catch (IOException exception) {
			throw new IllegalStateException("Không đọc được JSON Schema tại " + location
					+ ". Hãy chạy `npm run contracts:build` trong /frontend rồi build lại backend.",
					exception);
		}
		this.schema = SchemaRegistry.withDefaultDialect(SpecificationVersion.DRAFT_2020_12)
				.getSchema(source);
	}

	public JsonNode source() {
		return source;
	}

	public List<Error> validate(JsonNode document) {
		return schema.validate(document);
	}

	public static FieldError toFieldError(Error error) {
		String path = error.getInstanceLocation().toString();
		String field = path.isEmpty() || "$".equals(path) ? "(gốc)" : path;
		String translated = KEYWORD_MESSAGES.get(error.getKeyword());
		String detail = translated == null ? error.getMessage()
				: translated + " (" + error.getMessage() + ")";
		return new FieldError(field, detail);
	}
}
