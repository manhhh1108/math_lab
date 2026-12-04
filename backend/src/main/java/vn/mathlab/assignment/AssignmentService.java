package vn.mathlab.assignment;

import java.time.Clock;
import java.util.List;
import java.util.UUID;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import vn.mathlab.assignment.AssignmentDtos.CreateRequest;
import vn.mathlab.assignment.AssignmentDtos.Detail;
import vn.mathlab.assignment.AssignmentDtos.Summary;
import vn.mathlab.classroom.ClassroomAccess;
import vn.mathlab.common.CurrentUser;
import vn.mathlab.experiment.ExperimentCatalog;
import vn.mathlab.experiment.ExperimentCatalog.CurrentVersion;

@Service
class AssignmentService {

	private final AssignmentRepository assignments;
	private final ExperimentCatalog experiments;
	private final ClassroomAccess classroomAccess;
	private final CurrentUser currentUser;
	private final Clock clock;

	AssignmentService(AssignmentRepository assignments, ExperimentCatalog experiments,
			ClassroomAccess classroomAccess, CurrentUser currentUser, Clock clock) {
		this.assignments = assignments;
		this.experiments = experiments;
		this.classroomAccess = classroomAccess;
		this.currentUser = currentUser;
		this.clock = clock;
	}

	@Transactional
	Summary create(CreateRequest request) {
		CurrentVersion version = experiments.currentVersion(request.experimentId());
		return Summary.of(assignments.save(new Assignment(request.classroomId(), version.versionId(),
				version.title(), request.dueAt(), currentUser.requireId(), clock.instant())));
	}

	@Transactional(readOnly = true)
	List<Summary> list(UUID classroomId) {
		return assignments.findByClassroomIdOrderByCreatedAtDesc(classroomId).stream()
				.map(Summary::of).toList();
	}

	@Transactional(readOnly = true)
	Detail open(UUID id) {
		Assignment found = assignments.findById(id)
				.filter(each -> classroomAccess.canView(each.getClassroomId()))
				.orElseThrow(AssignmentAccess::notFound);
		return new Detail(found.getId(), found.getTitle(), found.getDueAt(),
				experiments.specWithoutAnswers(found.getExperimentVersionId()));
	}

	@Transactional
	void delete(UUID id) {
		assignments.deleteById(id);
	}
}
