package vn.mathlab.experiment;

import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import tools.jackson.databind.JsonNode;
import vn.mathlab.common.FieldError;

/**
 * Luật liên trường của {@code ExperimentSpec}. Zod có các luật này nhưng JSON
 * Schema không diễn tả được, nên phải cài lại ở đây. Chỉ gọi khi spec đã đúng
 * JSON Schema.
 */
final class ExperimentSpecRules {

	/** Trùng với {@code SOLID_DIMENSIONS} trong {@code scenes.ts}. */
	private static final Map<String, List<String>> SOLID_DIMENSIONS = Map.of(
			"cuboid", List.of("length", "width", "height"),
			"cube", List.of("edge"),
			"prism", List.of("sides", "edge", "height"),
			"pyramid", List.of("sides", "edge", "height"),
			"cylinder", List.of("radius", "height"),
			"cone", List.of("radius", "height"),
			"sphere", List.of("radius"));

	private ExperimentSpecRules() {
	}

	static List<FieldError> check(JsonNode spec) {
		List<FieldError> errors = new ArrayList<>();
		checkConstruction(spec.path("scene").path("construction"), errors);
		checkSolid(spec.path("scene"), errors);
		checkBalance(spec.path("scene"), errors);
		checkParameters(spec, errors);
		return errors;
	}

	/** Dựng trước, dùng sau: nhờ vậy hình không bao giờ có phụ thuộc vòng. */
	private static void checkConstruction(JsonNode steps, List<FieldError> errors) {
		Set<String> built = new HashSet<>();
		for (int i = 0; i < steps.size(); i++) {
			JsonNode step = steps.get(i);
			String id = step.path("id").asString();
			String field = "/scene/construction/" + i;
			for (JsonNode input : step.path("inputs")) {
				if (!built.contains(input.asString())) {
					errors.add(new FieldError(field, "Bước \"" + id + "\" dùng đối tượng \""
							+ input.asString() + "\" chưa được dựng trước đó."));
				}
			}
			if (!built.add(id)) {
				errors.add(new FieldError(field, "Đối tượng \"" + id + "\" bị trùng."));
			}
		}
	}

	private static void checkSolid(JsonNode scene, List<FieldError> errors) {
		String solid = scene.path("solid").asString("");
		for (String dimension : SOLID_DIMENSIONS.getOrDefault(solid, List.of())) {
			if (!scene.path("dimensions").has(dimension)) {
				errors.add(new FieldError("/scene/dimensions",
						"Khối \"" + solid + "\" thiếu kích thước \"" + dimension + "\"."));
			}
		}
	}

	/** Cân không có khối lượng âm, và mỗi hộp x phải có đúng một khối lượng. */
	private static void checkBalance(JsonNode scene, List<FieldError> errors) {
		if (!scene.path("model").asString("").equals("balance")) {
			return;
		}
		int boxes = scene.at("/left/x").asInt() - scene.at("/right/x").asInt();
		int weights = scene.at("/right/ones").asInt() - scene.at("/left/ones").asInt();
		if (boxes == 0 || boxes * weights < 0) {
			errors.add(new FieldError("/scene/left",
					"Phương trình của cân phải có đúng một nghiệm không âm."));
		}
	}

	private static void checkParameters(JsonNode spec, List<FieldError> errors) {
		Set<String> keys = new HashSet<>();
		JsonNode parameters = spec.path("parameters");
		for (int i = 0; i < parameters.size(); i++) {
			String key = parameters.get(i).path("key").asString();
			if (!keys.add(key)) {
				errors.add(new FieldError("/parameters/" + i + "/key",
						"Khoá tham số \"" + key + "\" bị trùng."));
			}
		}

		// Cổng nhắc tới tham số không có thật sẽ không bao giờ mở, học sinh kẹt luôn.
		JsonNode gate = spec.path("steps").path("experiment").path("gate");
		List<String> referenced = new ArrayList<>();
		gate.path("keys").forEach(key -> referenced.add(key.asString()));
		if (gate.has("key")) {
			referenced.add(gate.get("key").asString());
		}
		for (String key : referenced) {
			if (!keys.contains(key)) {
				errors.add(new FieldError("/steps/experiment/gate",
						"Cổng tham chiếu tham số \"" + key + "\" không có trong danh sách parameters."));
			}
		}
	}
}
