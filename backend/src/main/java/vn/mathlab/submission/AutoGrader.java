package vn.mathlab.submission;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.ArrayList;
import java.util.List;
import java.util.Optional;
import java.util.stream.StreamSupport;
import org.springframework.http.HttpStatus;
import tools.jackson.databind.JsonNode;
import vn.mathlab.common.ApiErrorType;
import vn.mathlab.common.ApiException;
import vn.mathlab.submission.GradingResult.GradedAnswer;

/**
 * Chấm bài bằng đáp án chỉ có trên máy chủ.
 *
 * <p>Dự đoán sai <strong>không bị trừ điểm</strong>. Nếu trừ, học sinh sẽ tìm đáp án
 * trước thay vì nói thật suy nghĩ của mình.
 */
final class AutoGrader {

	/** 3.6 - 3.5 trên máy tính lớn hơn 0.1 một chút; không để học sinh mất điểm vì thế. */
	private static final double ROUNDING_ERROR = 1e-9;

	private AutoGrader() {
	}

	static GradingResult grade(JsonNode spec, JsonNode payload) {
		List<GradedAnswer> answers = new ArrayList<>();
		Boolean predictionCorrect = null;
		boolean needsTeacher = false;
		int gradable = 0;
		int correct = 0;

		for (String step : List.of("predict", "observe", "conclude")) {
			JsonNode question = spec.path("steps").path(step).path("question");
			JsonNode entry = payload.path(step);
			if (question.isMissingNode() && entry.isMissingNode()) {
				continue;
			}
			if (!question.path("id").equals(entry.path("questionId"))) {
				throw invalid(step);
			}
			GradedAnswer graded = gradeOne(step, question, entry.path("value"));
			answers.add(graded);

			if (step.equals("predict")) {
				predictionCorrect = graded.correct();
			}
			else if (graded.correct() != null) {
				gradable++;
				correct += graded.correct() ? 1 : 0;
			}
			else {
				needsTeacher |= question.path("type").asString().equals("text");
			}
		}

		BigDecimal score = gradable == 0 ? null : BigDecimal.valueOf(10L * correct)
				.divide(BigDecimal.valueOf(gradable), 2, RoundingMode.HALF_UP);
		return new GradingResult(score, predictionCorrect, needsTeacher, answers);
	}

	private static GradedAnswer gradeOne(String step, JsonNode question, JsonNode value) {
		JsonNode expected = question.path("expectedAnswer");
		String shown;
		Boolean correct = null;
		String answerKey = null;
		switch (question.path("type").asString() + "/" + value.path("type").asString()) {
			case "multipleChoice/choice" -> {
				shown = optionLabel(question, value.path("optionId")).orElseThrow(() -> invalid(step));
				if (!expected.isMissingNode()) {
					correct = expected.equals(value.path("optionId"));
					answerKey = optionLabel(question, expected).orElse(null);
				}
			}
			case "numeric/numeric" -> {
				String raw = value.path("raw").asString();
				String unit = question.path("unit").asString(null);
				// Em đã gõ kèm đơn vị ("3,5 cm") thì không ghép thêm lần nữa thành "3,5 cm cm".
				boolean typedUnit = NumericAnswers.parse(raw, null) == null;
				shown = typedUnit || unit == null ? raw.strip() : raw.strip() + " " + unit;
				if (!expected.isMissingNode()) {
					Double parsed = NumericAnswers.parse(raw, unit);
					correct = parsed != null && Math.abs(parsed - expected.path("value").asDouble())
							<= expected.path("tolerance").asDouble() + ROUNDING_ERROR;
					answerKey = vietnameseNumber(expected.path("value").asDouble())
							+ (unit == null ? "" : " " + unit);
				}
			}
			case "text/text" -> shown = value.path("text").asString();
			default -> throw invalid(step);
		}
		return new GradedAnswer(step, question.path("prompt").asString(), shown, correct, answerKey);
	}

	private static Optional<String> optionLabel(JsonNode question, JsonNode optionId) {
		return StreamSupport.stream(question.path("options").spliterator(), false)
				.filter(option -> option.path("id").equals(optionId))
				.findFirst().map(option -> option.path("label").asString());
	}

	/** 3.5 → "3,5"; 120.0 → "120": viết như trong sách giáo khoa Việt Nam. */
	private static String vietnameseNumber(double value) {
		return BigDecimal.valueOf(value).stripTrailingZeros().toPlainString().replace('.', ',');
	}

	private static ApiException invalid(String step) {
		return new ApiException(ApiErrorType.VALIDATION_FAILED, HttpStatus.BAD_REQUEST,
				"Câu trả lời ở bước \"" + step + "\" không khớp với đề bài.");
	}
}
