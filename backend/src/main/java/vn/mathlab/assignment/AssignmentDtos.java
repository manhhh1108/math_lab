package vn.mathlab.assignment;

import jakarta.validation.constraints.Future;
import jakarta.validation.constraints.NotNull;
import java.time.Instant;
import java.util.UUID;
import tools.jackson.databind.JsonNode;

final class AssignmentDtos {

	private AssignmentDtos() {
	}

	record CreateRequest(
			@NotNull(message = "Thiếu lớp được giao.") UUID classroomId,
			@NotNull(message = "Thiếu bài cần giao.") UUID experimentId,
			@Future(message = "Hạn nộp phải ở tương lai.") Instant dueAt) {
	}

	record Summary(UUID id, String title, Instant dueAt) {

		static Summary of(Assignment assignment) {
			return new Summary(assignment.getId(), assignment.getTitle(), assignment.getDueAt());
		}
	}

	record Detail(UUID id, String title, Instant dueAt, JsonNode spec) {
	}
}
