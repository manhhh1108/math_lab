package vn.mathlab.common;

import java.time.Clock;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

/**
 * Đồng hồ hệ thống dưới dạng bean.
 *
 * <p>Nhờ tiêm {@link Clock} thay vì gọi thẳng {@code Instant.now()}, các test về
 * hạn dùng token có thể tua thời gian tới tương lai mà không phải chờ thật.
 */
@Configuration
class ClockConfig {

	@Bean
	Clock systemClock() {
		return Clock.systemUTC();
	}
}
