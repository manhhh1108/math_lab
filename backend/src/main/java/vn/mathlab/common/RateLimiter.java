package vn.mathlab.common;

import java.time.Duration;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.dao.DataAccessException;
import org.springframework.data.redis.core.StringRedisTemplate;
import org.springframework.stereotype.Component;

/**
 * Bộ đếm cửa sổ cố định trên Redis.
 *
 * <p>Thuật toán cố ý đơn giản để giải thích được: mỗi khoá là một cặp
 * (đối tượng bị giới hạn, số thứ tự cửa sổ thời gian). Lần gọi đầu tiên trong
 * cửa sổ tạo khoá và đặt luôn thời hạn sống bằng độ dài cửa sổ, nên Redis tự
 * dọn rác — không cần tác vụ quét định kỳ.
 *
 * <p><strong>Redis hỏng thì cho qua, không chặn.</strong> Rate limit là lớp bảo
 * vệ phụ; để nó làm sập việc học khi Redis trục trặc là đánh đổi sai.
 */
@Component
public class RateLimiter {

	private static final Logger log = LoggerFactory.getLogger(RateLimiter.class);

	private final StringRedisTemplate redis;

	RateLimiter(StringRedisTemplate redis) {
		this.redis = redis;
	}

	/**
	 * Ghi nhận một lần gọi và cho biết có vượt ngưỡng không.
	 *
	 * @param bucket   tên nhóm, ví dụ {@code login:ip}
	 * @param identity đối tượng bị đếm: địa chỉ IP hoặc id người dùng
	 * @param limit    số lần tối đa trong một cửa sổ
	 * @param window   độ dài cửa sổ
	 * @return {@code true} nếu lần gọi này vẫn trong hạn mức
	 */
	public boolean tryConsume(String bucket, String identity, int limit, Duration window) {
		long windowIndex = System.currentTimeMillis() / window.toMillis();
		String key = "rl:" + bucket + ':' + identity + ':' + windowIndex;

		try {
			Long count = redis.opsForValue().increment(key);
			if (count == null) return true;
			if (count == 1L) {
				// Đặt hạn sống ngay ở lần đầu để khoá tự biến mất khi hết cửa sổ.
				redis.expire(key, window);
			}
			return count <= limit;
		}
		catch (DataAccessException exception) {
			log.warn("Không đếm được rate limit trên Redis, tạm cho qua: {}",
					exception.getMessage());
			return true;
		}
	}
}
