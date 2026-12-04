package vn.mathlab.experiment;

import jakarta.persistence.criteria.Predicate;
import java.security.SecureRandom;
import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.util.ArrayList;
import java.util.Base64;
import java.util.List;
import java.util.Locale;
import java.util.UUID;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import tools.jackson.databind.JsonNode;
import vn.mathlab.common.ApiErrorType;
import vn.mathlab.common.ApiException;
import vn.mathlab.common.CurrentUser;
import vn.mathlab.common.PageResponse;
import vn.mathlab.experiment.ExperimentDtos.CreateRequest;
import vn.mathlab.experiment.ExperimentDtos.Detail;
import vn.mathlab.experiment.ExperimentDtos.Scope;
import vn.mathlab.experiment.ExperimentDtos.ShareResponse;
import vn.mathlab.experiment.ExperimentDtos.Summary;
import vn.mathlab.experiment.ExperimentDtos.UpdateRequest;
import vn.mathlab.experiment.ExperimentDtos.VersionSummary;

/**
 * Nghiệp vụ quản lý bài. Quyền <em>sửa</em> do {@code @PreAuthorize} ở controller
 * chặn; quyền <em>đọc</em> kiểm tra tại đây vì phụ thuộc trạng thái của bài.
 */
@Service
class ExperimentService {

	private static final int MAX_PAGE_SIZE = 50;
	private static final int DEFAULT_SHARE_DAYS = 30;

	private final ExperimentRepository experiments;
	private final ExperimentVersionRepository versions;
	private final VersionStore versionStore;
	private final ShareLinkRepository shareLinks;
	private final ExperimentSpecValidator validator;
	private final ExperimentSecurity security;
	private final CurrentUser currentUser;
	private final Clock clock;
	private final SecureRandom random = new SecureRandom();

	ExperimentService(ExperimentRepository experiments, ExperimentVersionRepository versions,
			VersionStore versionStore, ShareLinkRepository shareLinks,
			ExperimentSpecValidator validator, ExperimentSecurity security, CurrentUser currentUser, Clock clock) {
		this.experiments = experiments;
		this.versions = versions;
		this.versionStore = versionStore;
		this.shareLinks = shareLinks;
		this.validator = validator;
		this.security = security;
		this.currentUser = currentUser;
		this.clock = clock;
	}

	@Transactional(readOnly = true)
	PageResponse<Summary> search(Scope scope, Integer grade, String engine, String keyword, int page,
			int size) {
		UUID userId = currentUser.requireId();
		Specification<Experiment> filter = (root, query, cb) -> {
			List<Predicate> conditions = new ArrayList<>();
			conditions.add(scope == Scope.MINE ? cb.equal(root.get("ownerId"), userId)
					: cb.equal(root.get("visibility"), Visibility.PUBLIC));
			if (grade != null) {
				conditions.add(cb.equal(root.get("grade"), grade.shortValue()));
			}
			if (engine != null) {
				conditions.add(cb.equal(root.get("engine"), engine));
			}
			if (keyword != null && !keyword.isBlank()) {
				conditions.add(cb.like(cb.lower(root.get("title")), likePattern(keyword), '\\'));
			}
			return cb.and(conditions.toArray(Predicate[]::new));
		};
		PageRequest pageable = PageRequest.of(Math.max(page, 0), Math.clamp(size, 1, MAX_PAGE_SIZE),
				// Thêm id để hai bài cùng thời điểm không đổi chỗ giữa các trang.
				Sort.by(Sort.Order.desc("updatedAt"), Sort.Order.asc("id")));
		return PageResponse.of(experiments.findAll(filter, pageable), Summary::of);
	}

	@Transactional(readOnly = true)
	Detail get(UUID id) {
		Experiment experiment = readable(id);
		return detail(experiment);
	}

	@Transactional
	Detail create(CreateRequest request) {
		validator.validate(request.spec());
		Visibility visibility = request.visibility() == null ? Visibility.PRIVATE : request.visibility();
		return create(request.spec(), visibility, null, null);
	}

	@Transactional
	Detail fork(UUID id) {
		Experiment source = readable(id);
		return create(versionStore.get(source.getCurrentVersionId()).spec(), Visibility.PRIVATE, source.getId(),
				"Sao chép từ bài \"" + source.getTitle() + "\"");
	}

	@Transactional
	Detail update(UUID id, UpdateRequest request) {
		validator.validate(request.spec());
		Experiment experiment = find(id);
		if (request.visibility() != null) {
			experiment.setVisibility(request.visibility());
		}
		return revise(experiment, request.version(), request.spec(), request.changeNote());
	}

	@Transactional
	Detail restore(UUID id, int versionNumber, long expectedVersion) {
		ExperimentVersion old = versions.findByExperimentIdAndVersionNumber(id, versionNumber)
				.orElseThrow(() -> ApiException.notFound("Không có phiên bản " + versionNumber + "."));
		return revise(find(id), expectedVersion, old.getSpec(),
				"Khôi phục từ phiên bản " + versionNumber);
	}

	@Transactional
	void delete(UUID id) {
		experiments.delete(find(id));
		try {
			// Flush ngay để khoá ngoại của bài đã giao báo lỗi tại đây, không phải lúc commit.
			experiments.flush();
		}
		catch (DataIntegrityViolationException exception) {
			throw new ApiException(ApiErrorType.CONFLICT, HttpStatus.CONFLICT,
					"Bài đang được giao cho một lớp. Hãy huỷ giao bài trước khi xoá.");
		}
	}

	@Transactional(readOnly = true)
	List<VersionSummary> history(UUID id) {
		return versions.findHistory(id);
	}

	@Transactional
	ShareResponse share(UUID id, Integer expiresInDays) {
		byte[] bytes = new byte[32];
		random.nextBytes(bytes);
		String token = Base64.getUrlEncoder().withoutPadding().encodeToString(bytes);

		Instant now = clock.instant();
		Instant expiresAt = now
				.plus(Duration.ofDays(expiresInDays == null ? DEFAULT_SHARE_DAYS : expiresInDays));
		shareLinks.save(new ShareLink(id, token, currentUser.requireId(), now, expiresAt));
		return new ShareResponse(token, expiresAt);
	}

	@Transactional
	void revokeShareLinks(UUID id) {
		shareLinks.revokeAll(id);
	}

	@Transactional(readOnly = true)
	Detail openShared(String token) {
		Experiment experiment = shareLinks.findUsable(token, clock.instant())
				.flatMap(link -> experiments.findById(link.getExperimentId()))
				.orElseThrow(() -> ApiException
						.notFound("Đường dẫn chia sẻ không tồn tại hoặc đã hết hạn."));
		return detail(experiment);
	}

	/* --------------------------------------------------------------- Nội bộ */

	private Detail create(JsonNode spec, Visibility visibility, UUID forkedFromId, String note) {
		Experiment experiment = experiments
				.save(new Experiment(currentUser.requireId(), spec, visibility, forkedFromId));
		return addVersion(experiment, 1, spec, note);
	}

	private Detail revise(Experiment experiment, long expectedVersion, JsonNode spec, String note) {
		// Tab kia đã lưu xong từ trước: @Version không tự phát hiện được vì bản ghi
		// vừa đọc lên đã là bản mới, nên phải so với version client đang giữ.
		if (experiment.getVersion() != expectedVersion) {
			throw new ApiException(ApiErrorType.CONFLICT, HttpStatus.CONFLICT,
					"Bài đã được sửa ở nơi khác. Hãy tải lại trước khi lưu.");
		}
		ExperimentVersion current = versions.findById(experiment.getCurrentVersionId()).orElseThrow();
		experiment.describe(spec);
		// Hai yêu cầu đến cùng lúc: @Version loại bớt một ngay tại lệnh UPDATE này.
		// Phải flush trước khi thêm phiên bản, vì Hibernate xếp INSERT trước UPDATE
		// và khi đó lỗi nổ ra ở ràng buộc UNIQUE thay vì ở khoá lạc quan.
		experiments.saveAndFlush(experiment);
		// Chỉ đổi chế độ hiển thị thì nội dung vẫn là phiên bản cũ.
		return spec.equals(current.getSpec()) ? detail(experiment, current.getVersionNumber(), spec)
				: addVersion(experiment, current.getVersionNumber() + 1, spec, note);
	}

	private Detail addVersion(Experiment experiment, int number, JsonNode spec, String note) {
		ExperimentVersion version = versions.save(new ExperimentVersion(experiment.getId(), number,
				spec, note, currentUser.requireId()));
		experiment.setCurrentVersionId(version.getId());
		// Flush để `version` trả về là giá trị cuối cùng, client dùng lưu tiếp được.
		experiments.flush();
		return detail(experiment, number, spec);
	}

	private Detail detail(Experiment experiment) {
		VersionStore.Content current = versionStore.get(experiment.getCurrentVersionId());
		return detail(experiment, current.number(), current.spec());
	}

	private Detail detail(Experiment experiment, int versionNumber, JsonNode spec) {
		JsonNode visible = security.canSeeAnswers() ? spec : ExperimentCatalog.withoutAnswers(spec);
		return new Detail(experiment.getId(), experiment.getTitle(), experiment.getEngine(),
				experiment.getVisibility(), experiment.getVersion(), versionNumber,
				experiment.getForkedFromId(), security.canEdit(experiment), visible);
	}

	private Experiment find(UUID id) {
		return experiments.findById(id).orElseThrow(ExperimentService::notFound);
	}

	private Experiment readable(UUID id) {
		return experiments.findById(id).filter(security::canRead)
				.orElseThrow(ExperimentService::notFound);
	}

	private static ApiException notFound() {
		return ApiException.notFound("Không tìm thấy bài thí nghiệm.");
	}

	/** {@code %} và {@code _} người dùng gõ là ký tự thường, không phải ký tự đại diện. */
	private static String likePattern(String keyword) {
		String escaped = keyword.strip().toLowerCase(Locale.ROOT).replaceAll("([\\\\%_])", "\\\\$1");
		return "%" + escaped + "%";
	}
}
