package vn.mathlab.submission;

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

	/** @return {@code null} nếu không hiểu được */
	static Double parse(String raw) {
		String text = SPACES.matcher(MINUS_SIGNS.matcher(raw).replaceAll("-")).replaceAll("");
		String[] parts = text.split("/", -1);
		Double numerator = decimal(parts[0]);
		if (parts.length == 1 || numerator == null) {
			return numerator;
		}
		Double denominator = parts.length == 2 ? decimal(parts[1]) : null;
		return denominator == null || denominator == 0 ? null : numerator / denominator;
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
