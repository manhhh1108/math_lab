package vn.mathlab.submission;

import java.util.UUID;
import org.springframework.stereotype.Component;
import vn.mathlab.assignment.AssignmentAccess;

@Component("submissionSecurity")
class SubmissionSecurity {

	private final SubmissionRepository submissions;
	private final AssignmentAccess assignments;

	SubmissionSecurity(SubmissionRepository submissions, AssignmentAccess assignments) {
		this.submissions = submissions;
		this.assignments = assignments;
	}

	/** Chỉ giáo viên của lớp được giao mới chấm được bài. */
	public boolean canGrade(UUID submissionId) {
		return submissions.findById(submissionId)
				.filter(found -> assignments.canManage(found.getAssignmentId())).isPresent();
	}
}
