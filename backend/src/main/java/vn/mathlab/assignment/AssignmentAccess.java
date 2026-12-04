package vn.mathlab.assignment;

import java.time.Instant;
import java.util.UUID;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;
import vn.mathlab.classroom.ClassroomAccess;
import vn.mathlab.common.ApiException;

/** Cổng vào module {@code assignment} dành cho module chấm bài. */
@Component("assignmentAccess")
public class AssignmentAccess {

	public record OpenAssignment(UUID id, UUID experimentVersionId, Instant dueAt) {
	}

	private final AssignmentRepository assignments;
	private final ClassroomAccess classroomAccess;

	AssignmentAccess(AssignmentRepository assignments, ClassroomAccess classroomAccess) {
		this.assignments = assignments;
		this.classroomAccess = classroomAccess;
	}

	/** Bài không tồn tại cũng trả {@code false}, để không dò được id nào có thật. */
	public boolean canManage(UUID assignmentId) {
		return assignments.findById(assignmentId)
				.filter(found -> classroomAccess.canManage(found.getClassroomId())).isPresent();
	}

	/** @throws ApiException 404 nếu người đang thao tác không phải học sinh của lớp được giao */
	@Transactional(readOnly = true)
	public OpenAssignment forStudent(UUID assignmentId) {
		return assignments.findById(assignmentId)
				.filter(found -> classroomAccess.isStudent(found.getClassroomId()))
				.map(found -> new OpenAssignment(found.getId(), found.getExperimentVersionId(),
						found.getDueAt()))
				.orElseThrow(AssignmentAccess::notFound);
	}

	static ApiException notFound() {
		return ApiException.notFound("Không tìm thấy bài được giao.");
	}
}
