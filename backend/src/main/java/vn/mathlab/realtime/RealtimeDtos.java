package vn.mathlab.realtime;

import jakarta.validation.constraints.NotNull;
import java.util.Map;
import tools.jackson.databind.JsonNode;
import java.util.UUID;

/** DTO của module trình chiếu. */
final class RealtimeDtos {

	private RealtimeDtos() {
	}

	/**
	 * @param experimentId bài giáo viên muốn trình chiếu; máy chủ tự ghim phiên
	 *                     bản hiện hành, giống cách giao bài cho lớp
	 */
	record OpenSessionRequest(@NotNull UUID experimentId) {
	}

	/**
	 * @param sessionCode         mã để giáo viên đọc cho cả lớp
	 * @param experimentVersionId phiên bản bài đang trình chiếu
	 */
	record SessionResponse(String sessionCode, UUID experimentVersionId) {
	}

	/**
	 * Những gì máy học sinh cần để dựng màn hình theo dõi.
	 *
	 * @param sessionCode         mã phiên
	 * @param experimentVersionId phiên bản bài đang trình chiếu
	 * @param spec                đề bài <strong>đã lọc bỏ đáp án</strong>
	 */
	record JoinResponse(String sessionCode, UUID experimentVersionId, JsonNode spec) {
	}

	/**
	 * Gói tham số giáo viên đẩy xuống máy học sinh.
	 *
	 * <p>Chỉ chở giá trị các thanh trượt, không chở toàn bộ cảnh: một gói nặng
	 * vài chục byte thay vì vài kilobyte, đủ nhẹ để bắn 15–20 lần mỗi giây trên
	 * mạng trường học (ADR-0004 §2.4).
	 *
	 * @param parameters giá trị hiện tại của các tham số
	 * @param step       bước đang trình chiếu, để máy học sinh bám theo
	 */
	record ParameterUpdate(Map<String, Double> parameters, String step) {
	}

	/**
	 * Chỉ báo "bài này vừa có người nộp". Số liệu thì giáo viên tải lại từ
	 * {@code /api/analytics}, nơi đếm thẳng trong database nên luôn đúng, kể cả
	 * sau khi máy chủ khởi động lại.
	 *
	 * @param assignmentId bài vừa có người nộp
	 */
	record SubmissionNotice(UUID assignmentId) {
	}
}
