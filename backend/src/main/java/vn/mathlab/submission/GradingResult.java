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

	/**
	 * @param correct  {@code null} nếu câu này không chấm tự động
	 * @param expected đáp án viết cho người đọc ("3,5 cm", nhãn phương án đúng); {@code null}
	 *                 nếu không chấm tự động. Chỉ trả về sau khi đã nộp, nên không lộ đề trước.
	 *                 Bài nộp trước khi có trường này cũng là {@code null}.
	 */
	record GradedAnswer(String step, String prompt, String answer, Boolean correct, String expected) {
	}
}
