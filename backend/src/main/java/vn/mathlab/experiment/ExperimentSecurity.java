package vn.mathlab.experiment;

import java.util.UUID;
import org.springframework.stereotype.Component;
import vn.mathlab.common.CurrentUser;

/**
 * Quyền theo <strong>chủ sở hữu</strong>, gọi từ {@code @PreAuthorize}. Vai trò
 * giáo viên thôi chưa đủ: thiếu lớp này, giáo viên A đoán được id là sửa được bài
 * của giáo viên B (lỗ hổng IDOR).
 */
@Component("experimentSecurity")
class ExperimentSecurity {

	private final ExperimentRepository experiments;
	private final CurrentUser currentUser;

	ExperimentSecurity(ExperimentRepository experiments, CurrentUser currentUser) {
		this.experiments = experiments;
		this.currentUser = currentUser;
	}

	/** Bài không tồn tại cũng trả {@code false}, để không dò được id nào có thật. */
	public boolean canEdit(UUID experimentId) {
		return experiments.findById(experimentId).filter(this::canEdit).isPresent();
	}

	boolean canEdit(Experiment experiment) {
		return currentUser.hasAnyRole("ADMIN")
				|| currentUser.id().filter(experiment.getOwnerId()::equals).isPresent();
	}

	boolean canRead(Experiment experiment) {
		return experiment.getVisibility() != Visibility.PRIVATE || canEdit(experiment);
	}

	/** Học sinh và khách không được thấy đáp án. */
	boolean canSeeAnswers() {
		return currentUser.hasAnyRole("TEACHER", "ADMIN");
	}
}
