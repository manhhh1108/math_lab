package vn.mathlab.submission;

import java.math.BigDecimal;
import java.util.List;

/**
 * @param score             thang 10; {@code null} nếu không có câu nào chấm tự động được
 * @param predictionCorrect {@code null} nếu câu dự đoán không có đáp án
 * @param needsTeacher      có câu tự luận phải chấm tay
 */
record GradingResult(BigDecimal score, Boolean predictionCorrect, boolean needsTeacher,
		List<GradedAnswer> answers) {

	/** @param correct {@code null} nếu câu này không chấm tự động */
	record GradedAnswer(String step, String prompt, String answer, Boolean correct) {
	}
}
