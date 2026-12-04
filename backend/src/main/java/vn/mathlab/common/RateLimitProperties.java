package vn.mathlab.common;

import java.time.Duration;
import org.springframework.boot.context.properties.ConfigurationProperties;

/**
 * Ngưỡng giới hạn tốc độ gọi API (ADR-0004 §2.3).
 *
 * <p>Ngưỡng cố ý rộng: cả phòng máy của trường thường đi ra Internet qua
 * <strong>một địa chỉ IP duy nhất</strong> (NAT). Nếu đếm theo IP với ngưỡng
 * chặt như dịch vụ công cộng thì 40 học sinh đăng nhập đầu giờ sẽ tự chặn lẫn
 * nhau — hỏng cả tiết học vì một biện pháp bảo vệ.
 *
 * @param enabled      tắt được để chạy test và phát triển cục bộ
 * @param window       độ dài cửa sổ đếm
 * @param loginPerIp   số lần gọi /api/auth/login cho mỗi IP trong một cửa sổ
 * @param sharePerIp   số lần mở /api/share/{token} cho mỗi IP trong một cửa sổ
 * @param userRequests số yêu cầu của một tài khoản đã đăng nhập trong một cửa sổ
 */
@ConfigurationProperties(prefix = "mathlab.rate-limit")
public record RateLimitProperties(boolean enabled, Duration window, int loginPerIp,
		int sharePerIp, int userRequests) {

	public RateLimitProperties {
		if (window == null || window.isZero() || window.isNegative()) {
			throw new IllegalStateException("mathlab.rate-limit.window phải là khoảng dương.");
		}
		if (loginPerIp < 1 || sharePerIp < 1 || userRequests < 1) {
			throw new IllegalStateException("Mọi ngưỡng rate limit phải lớn hơn 0.");
		}
	}
}
