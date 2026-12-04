package vn.mathlab.submission;

import java.util.List;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;

interface SubmissionRepository extends JpaRepository<Submission, UUID> {

	List<Submission> findByAssignmentId(UUID assignmentId);

	List<Submission> findByStudentId(UUID studentId);
}
