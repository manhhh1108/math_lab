package vn.mathlab.submission;

import java.text.Normalizer;
import java.util.Locale;
import java.util.regex.Pattern;

/**
 * Đọc đáp án số theo thói quen viết của học sinh Việt Nam: {@code 3,5}, {@code 3.5},
 * {@code 7/2}, {@code 1.000}. Phải cho kết quả giống hệt {@code core/grading/numeric.ts};
 * hai bên cùng chạy qua bảng {@code numeric-answers.json}.
 */
final class NumericAnswers {

	private static final Pattern MINUS_SIGNS = Pattern.compile("[−‒–—]");
	private static final Pattern SPACES = Pattern.compile("[\\s\\u00A0]");
	private static final Pattern THOUSAND_GROUPS = Pattern.compile("[1-9]\\d{0,2}(?:\\.\\d{3})+");
	private static final Pattern PLAIN_DECIMAL = Pattern.compile("\\d+(?:\\.\\d+)?|\\.\\d+");

	private NumericAnswers() {
	}

	/**
	 * @param unit đơn vị của câu hỏi, có thể {@code null}; học sinh gõ kèm đúng đơn vị này
	 *             ("9 cm") thì vẫn đọc được số
	 * @return {@code null} nếu không hiểu được
	 */
	static Double parse(String raw, String unit) {
		String text = stripUnit(SPACES.matcher(MINUS_SIGNS.matcher(raw).replaceAll("-")).replaceAll(""), unit);
		String[] parts = text.split("/", -1);
		Double numerator = decimal(parts[0]);
		if (parts.length == 1 || numerator == null) {
			return numerator;
		}
		Double denominator = parts.length == 2 ? decimal(parts[1]) : null;
		return denominator == null || denominator == 0 ? null : numerator / denominator;
	}

	/**
	 * Bỏ đơn vị ở cuối đáp án, chỉ khi đó đúng là đơn vị của câu hỏi: "9 m" ở câu đơn vị
	 * cm là sai thật, không đoán hộ. So sánh trên dạng chuẩn hoá: chữ hoa/thường, cm²/cm2/cm^2,
	 * °/độ, chữ có dấu gõ liền hay tách rời (NFC). Phải giống hệt {@code stripUnit} bên TS.
	 */
	private static String stripUnit(String answer, String unit) {
		if (unit == null) {
			return answer;
		}
		String wanted = canonicalUnit(unit);
		String typed = canonicalUnit(answer);
		if (wanted.isEmpty() || !typed.endsWith(wanted)) {
			return answer;
		}
		return typed.substring(0, typed.length() - wanted.length());
	}

	private static String canonicalUnit(String text) {
		String folded = Normalizer.normalize(text, Normalizer.Form.NFC).toLowerCase(Locale.ROOT);
		return SPACES.matcher(folded).replaceAll("")
				.replace("^", "")
				.replace("²", "2")
				.replace("³", "3")
				.replace("độ", "°");
	}

	private static Double decimal(String token) {
		boolean signed = token.startsWith("-") || token.startsWith("+");
		String plain = toPlainDecimal(signed ? token.substring(1) : token);
		if (!PLAIN_DECIMAL.matcher(plain).matches()) {
			return null;
		}
		return token.startsWith("-") ? -Double.parseDouble(plain) : Double.parseDouble(plain);
	}

	private static String toPlainDecimal(String body) {
		int lastDot = body.lastIndexOf('.');
		int lastComma = body.lastIndexOf(',');
		if (lastDot >= 0 && lastComma >= 0) {
			// Có cả hai dấu thì dấu đứng sau là dấu thập phân.
			return lastComma > lastDot ? body.replace(".", "").replace(',', '.') : body.replace(",", "");
		}
		if (lastDot >= 0 && THOUSAND_GROUPS.matcher(body).matches()) {
			return body.replace(".", "");
		}
		return body.replace(',', '.');
	}
}
