package vn.mathlab.experiment;

import java.util.UUID;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.node.ObjectNode;
import vn.mathlab.common.ApiException;

/** Cổng vào module {@code experiment} dành cho các module khác. */
@Service
public class ExperimentCatalog {

	/** Bản chụp hiện tại của một bài, sẵn sàng để giao cho lớp. */
	public record CurrentVersion(UUID versionId, String title) {
	}

	private final ExperimentRepository experiments;
	private final ExperimentVersionRepository versions;
	private final ExperimentSecurity security;

	ExperimentCatalog(ExperimentRepository experiments, ExperimentVersionRepository versions,
			ExperimentSecurity security) {
		this.experiments = experiments;
		this.versions = versions;
		this.security = security;
	}

	/** @throws ApiException 404 nếu người đang thao tác không được xem bài này */
	@Transactional(readOnly = true)
	public CurrentVersion currentVersion(UUID experimentId) {
		return experiments.findById(experimentId).filter(security::canRead)
				.map(found -> new CurrentVersion(found.getCurrentVersionId(), found.getTitle()))
				.orElseThrow(() -> ApiException.notFound("Không tìm thấy bài thí nghiệm."));
	}

	/** Nội dung đầy đủ <strong>kèm đáp án</strong>; chỉ dùng để chấm điểm. */
	@Transactional(readOnly = true)
	public JsonNode specWithAnswers(UUID versionId) {
		return versions.findById(versionId).orElseThrow().getSpec();
	}

	@Transactional(readOnly = true)
	public JsonNode specWithoutAnswers(UUID versionId) {
		return withoutAnswers(specWithAnswers(versionId));
	}

	static JsonNode withoutAnswers(JsonNode spec) {
		JsonNode copy = spec.deepCopy();
		for (JsonNode step : copy.path("steps")) {
			if (step.path("question") instanceof ObjectNode question) {
				question.remove("expectedAnswer");
			}
		}
		return copy;
	}
}
