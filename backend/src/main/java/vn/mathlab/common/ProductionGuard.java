package vn.mathlab.common;

import java.util.ArrayList;
import java.util.List;
import org.springframework.core.env.Environment;
import org.springframework.stereotype.Component;

/**
 * Không cho máy chủ chạy thật với các giá trị mặc định ai cũng đọc được trên GitHub.
 *
 * <p>Giá trị mặc định giúp chạy thử chỉ bằng một lệnh, nhưng cũng rất dễ bị bỏ quên
 * khi đưa lên mạng: khoá JWT mặc định cho phép bất kỳ ai tự ký token giáo viên. Vì
 * vậy khi {@code MATHLAB_PRODUCTION=true}, ứng dụng dừng ngay lúc khởi động và nêu
 * <strong>mọi</strong> chỗ còn sai trong một lần, thay vì chạy tiếp với lỗ hổng.
 */
@Component
class ProductionGuard {

	static final String DEFAULT_JWT_SECRET = "doi-khoa-nay-truoc-khi-trien-khai-that-32ky-tu";

	ProductionGuard(Environment environment) {
		if (!environment.getProperty("mathlab.production", Boolean.class, false)) {
			return;
		}
		List<String> problems = problems(environment);
		if (!problems.isEmpty()) {
			throw new IllegalStateException("MATHLAB_PRODUCTION=true nhưng cấu hình chưa an toàn:\n- "
					+ String.join("\n- ", problems));
		}
	}

	static List<String> problems(Environment environment) {
		List<String> problems = new ArrayList<>();
		if (DEFAULT_JWT_SECRET.equals(environment.getProperty("mathlab.auth.jwt-secret"))) {
			problems.add("MATHLAB_JWT_SECRET còn là khoá mặc định. Hãy đặt một chuỗi ngẫu nhiên dài ít nhất 32 ký tự.");
		}
		if ("giao-vien".equals(environment.getProperty("mathlab.auth.teacher-code"))) {
			problems.add("MATHLAB_TEACHER_CODE còn là mã mặc định. Hãy đổi mã, hoặc để trống để tắt đăng ký giáo viên.");
		}
		if ("mathlab".equals(environment.getProperty("spring.datasource.password"))) {
			problems.add("MATHLAB_DB_PASSWORD còn là mật khẩu mặc định.");
		}
		if (environment.getProperty("mathlab.realtime.allowed-origins", "").contains("localhost")) {
			problems.add("MATHLAB_ALLOWED_ORIGINS còn chứa localhost. Hãy đặt thành địa chỉ thật, ví dụ https://toan.truong.edu.vn.");
		}
		return problems;
	}
}
