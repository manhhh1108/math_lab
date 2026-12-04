package vn.mathlab.realtime;

import jakarta.validation.constraints.NotNull;
import java.util.Map;
import java.util.UUID;

/** DTO của module trình chiếu. */
final class RealtimeDtos {

	private RealtimeDtos() {
	}

	/**
	 * @param experimentVersionId phiên bản bài giáo viên muốn trình chiếu
	 */
	record OpenSessionRequest(@NotNull UUID experimentVersionId) {
	}

	/**
	 * @param sessionCode         mã để giáo viên đọc cho cả lớp
	 * @param experimentVersionId phiên bản bài đang trình chiếu
	 */
	record SessionResponse(String sessionCode, UUID experimentVersionId) {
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
	 * @param assignmentId   bài tập đang theo dõi
	 * @param submitted      số bài đã nộp
	 * @param predictedRight số học sinh dự đoán ban đầu đúng
	 */
	record SubmissionStats(UUID assignmentId, long submitted, long predictedRight) {
	}
}
