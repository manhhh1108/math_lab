package vn.mathlab.classroom;

import java.text.Normalizer;
import java.util.Locale;

/**
 * Sinh tên đăng nhập dễ nhớ cho học sinh từ họ tên.
 *
 * <p>Lấy <strong>tên gọi</strong> (từ cuối của họ tên) bỏ dấu, ví dụ "Nguyễn Minh Khôi" thành
 * {@code khoi}. Học sinh nhớ tên mình dễ hơn một chuỗi ngẫu nhiên; phần đuôi là mã lớp
 * ({@code khoi.k7mp2q}) để tên đăng nhập không trùng giữa các lớp.
 */
final class Usernames {

	/** Tên có ký tự lạ (ví dụ chỉ có dấu câu) thì dùng tạm "hs" – vẫn được đánh số cho khỏi trùng. */
	private static final String FALLBACK = "hs";
	private static final int MAX_STEM = 20;

	private Usernames() {
	}

	/** "Nguyễn Minh Khôi" → {@code khoi}; "Đặng Đức" → {@code duc}. */
	static String stem(String fullName) {
		String[] words = fullName.strip().split("\\s+");
		String given = words[words.length - 1];
		// NFD tách chữ có dấu thành chữ gốc + dấu rời, rồi xoá các dấu rời đó.
		// Riêng "đ" là một chữ cái riêng chứ không phải "d" + dấu, nên phải đổi tay.
		String plain = Normalizer.normalize(given, Normalizer.Form.NFD)
				.replaceAll("\\p{M}", "")
				.replace('đ', 'd').replace('Đ', 'D')
				.toLowerCase(Locale.ROOT)
				.replaceAll("[^a-z0-9]", "");
		if (plain.isEmpty()) {
			return FALLBACK;
		}
		return plain.length() > MAX_STEM ? plain.substring(0, MAX_STEM) : plain;
	}

	/** {@code .k7mp2q}: mã lớp viết thường, đọc to trong lớp vẫn không nhầm. */
	static String suffix(String joinCode) {
		return "." + joinCode.toLowerCase(Locale.ROOT);
	}
}
