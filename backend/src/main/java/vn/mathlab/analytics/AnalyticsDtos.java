package vn.mathlab.analytics;

import java.util.List;
import java.util.UUID;

final class AnalyticsDtos {

	private AnalyticsDtos() {
	}

	/**
	 * @param predicted      số em có câu dự đoán chấm được
	 * @param predictedRight số em dự đoán đúng
	 * @param changedMind    số em dự đoán sai nhưng kết luận đúng
	 */
	record Summary(UUID assignmentId, int submitted, int predicted, int predictedRight,
			int changedMind) {
	}

	/** Một đáp án và số em đã chọn nó. */
	record AnswerCount(String step, String prompt, String answer, Boolean correct, int students) {
	}

	record Report(List<AnswerCount> answers, List<UUID> missingStudentIds) {
	}
}
