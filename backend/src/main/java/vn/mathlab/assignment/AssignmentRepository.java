package vn.mathlab.assignment;

import java.util.List;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;

interface AssignmentRepository extends JpaRepository<Assignment, UUID> {

	List<Assignment> findByClassroomIdOrderByCreatedAtDesc(UUID classroomId);
}
