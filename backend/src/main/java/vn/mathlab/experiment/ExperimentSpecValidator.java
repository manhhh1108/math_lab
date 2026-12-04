package vn.mathlab.experiment;

import com.networknt.schema.Error;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.io.ResourceLoader;
import org.springframework.stereotype.Component;
import tools.jackson.databind.JsonNode;
import vn.mathlab.common.ApiException;
import vn.mathlab.common.ContractSchema;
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

	private static final String SCENE_BRANCHES = "/properties/scene/oneOf";

	private final ContractSchema schema;

	/**
	 * Vị trí trong schema của từng loại {@code scene}, theo engine. Engine có nhiều mẫu
	 * (đại số) thì khoá là {@code engine/model}.
	 */
	private final Map<String, String> sceneBranches = new LinkedHashMap<>();

	ExperimentSpecValidator(ResourceLoader resourceLoader,
			@Value("${mathlab.contracts.location}") String contractsLocation) {
		this.schema =
				new ContractSchema(resourceLoader, contractsLocation + "experiment-spec.schema.json");
		indexBranches(schema.source().at(SCENE_BRANCHES), SCENE_BRANCHES);
		if (sceneBranches.isEmpty()) {
			throw new IllegalStateException(
					"JSON Schema không có nhánh oneOf nào cho trường scene — hợp đồng dữ liệu đã thay đổi?");
		}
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
		String kind = engine + "/" + spec.path("scene").path("model").asString("");
		String branch = sceneBranches.getOrDefault(kind, sceneBranches.get(engine));

		List<FieldError> errors = schema.validate(spec).stream()
				.filter(error -> keepForBranch(error, branch))
				.map(ContractSchema::toFieldError)
				.distinct()
				.sorted(Comparator.comparing(FieldError::field).thenComparing(FieldError::message))
				.collect(Collectors.toCollection(ArrayList::new));

		if (branch == null) {
			// Engine không nhận ra thì mọi lỗi nhánh đều đã bị lọc bỏ, nên phải
			// tự nêu lỗi gốc — nếu không danh sách sẽ rỗng và spec lọt lưới.
			errors.addFirst(unknownScene(engine));
		}
		return errors.isEmpty() ? ExperimentSpecRules.check(spec) : List.copyOf(errors);
	}

	/**
	 * Giữ lại lỗi của đúng nhánh engine mà người dùng khai báo.
	 *
	 * <p>Nếu không lọc, một bài {@code graph2d} thiếu trường sẽ kéo theo hàng
	 * chục lỗi vô nghĩa của những engine còn lại ("thiếu trial", "thiếu
	 * allowNetAnimation"…), khiến danh sách lỗi trở nên vô dụng với giáo viên.
	 */
	private static boolean keepForBranch(Error error, String declaredBranch) {
		String location = String.valueOf(error.getSchemaLocation());
		if (location.contains(SCENE_BRANCHES + "/")) {
			// Dấu "/" ở cuối để nhánh 1 không khớp nhầm nhánh 10.
			return declaredBranch != null && location.contains(declaredBranch + "/");
		}
		// Lỗi "oneOf" bao trùm ở /scene chỉ lặp lại điều mà lỗi nhánh cụ thể
		// đã nói rõ hơn, nên bỏ đi cho gọn.
		return !("oneOf".equals(error.getKeyword())
				&& "/scene".equals(error.getInstanceLocation().toString()));
	}

	private FieldError unknownScene(String engine) {
		String models = sceneBranches.keySet().stream()
				.filter(kind -> kind.startsWith(engine + "/"))
				.map(kind -> kind.substring(engine.length() + 1))
				.collect(Collectors.joining(", "));
		if (!models.isEmpty()) {
			return new FieldError("/scene/model", "Trường model phải là một trong: " + models + ".");
		}
		String engines = sceneBranches.keySet().stream()
				.map(kind -> kind.split("/")[0]).distinct().collect(Collectors.joining(", "));
		return new FieldError("/scene/engine", "Trường engine phải là một trong: " + engines + ".");
	}

	private void indexBranches(JsonNode branches, String path) {
		for (int i = 0; i < branches.size(); i++) {
			JsonNode branch = branches.get(i);
			String branchPath = path + "/" + i;
			String engine = branch.at("/properties/engine/const").asString("");
			if (branch.has("oneOf")) {
				indexBranches(branch.get("oneOf"), branchPath + "/oneOf");
			}
			else if (!engine.isEmpty()) {
				String model = branch.at("/properties/model/const").asString("");
				sceneBranches.put(model.isEmpty() ? engine : engine + "/" + model, branchPath);
			}
		}
	}
}
