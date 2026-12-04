package vn.mathlab.experiment;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.time.Instant;
import java.util.UUID;
import tools.jackson.databind.JsonNode;

/** Dữ liệu vào/ra của API bài thí nghiệm. */
final class ExperimentDtos {

	private ExperimentDtos() {
	}

	/** Phạm vi tìm kiếm trong thư viện. */
	enum Scope {
		PUBLIC, MINE
	}

	record CreateRequest(
			@NotNull(message = "Thiếu nội dung bài.") JsonNode spec,
			Visibility visibility) {
	}

	/** @param version giá trị nhận được lúc mở bài, để phát hiện tab khác đã sửa */
	record UpdateRequest(
			@NotNull(message = "Thiếu nội dung bài.") JsonNode spec,
			Visibility visibility,
			@NotNull(message = "Thiếu version của bài đang sửa.") Long version,
			@Size(max = 500, message = "Ghi chú tối đa 500 ký tự.") String changeNote) {
	}

	record RestoreRequest(
			@NotNull(message = "Thiếu version của bài đang sửa.") Long version) {
	}

	record ShareRequest(
			@Min(value = 1, message = "Thời hạn tối thiểu 1 ngày.")
			@Max(value = 365, message = "Thời hạn tối đa 365 ngày.") Integer expiresInDays) {
	}

	record ShareResponse(String token, Instant expiresAt) {
	}

	record VersionSummary(int versionNumber, String changeNote, Instant createdAt) {
	}

	record Summary(UUID id, String title, String description, int grade, String curriculumRef,
			String engine, Visibility visibility, Instant updatedAt) {

		static Summary of(Experiment e) {
			return new Summary(e.getId(), e.getTitle(), e.getDescription(), e.getGrade(),
					e.getCurriculumRef(), e.getEngine(), e.getVisibility(), e.getUpdatedAt());
		}
	}

	/**
	 * @param version       khoá lạc quan, gửi lại khi lưu
	 * @param versionNumber số phiên bản nội dung, hiển thị cho người dùng
	 */
	record Detail(UUID id, String title, String engine, Visibility visibility, long version,
			int versionNumber, UUID forkedFromId, boolean canEdit, JsonNode spec) {
	}
}
