package vn.mathlab.common;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.time.Duration;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.mockito.junit.jupiter.MockitoSettings;
import org.mockito.quality.Strictness;
import org.springframework.dao.QueryTimeoutException;
import org.springframework.data.redis.core.StringRedisTemplate;
import org.springframework.data.redis.core.ValueOperations;

/** Bộ đếm cửa sổ cố định của {@link RateLimiter} (ADR-0004 §2.3). */
@ExtendWith(MockitoExtension.class)
@MockitoSettings(strictness = Strictness.LENIENT)
class RateLimiterTests {

	private static final Duration WINDOW = Duration.ofMinutes(1);

	@Mock
	private StringRedisTemplate redis;

	@Mock
	private ValueOperations<String, String> values;

	private RateLimiter limiter;

	@BeforeEach
	void setUp() {
		when(redis.opsForValue()).thenReturn(values);
		limiter = new RateLimiter(redis);
	}

	@Test
	void choQuaKhiChuaChamNguong() {
		when(values.increment(anyString())).thenReturn(3L);

		assertThat(limiter.tryConsume("login:ip", "10.0.0.1", 5, WINDOW)).isTrue();
	}

	@Test
	void choQuaOLanDungBangNguong() {
		when(values.increment(anyString())).thenReturn(5L);

		assertThat(limiter.tryConsume("login:ip", "10.0.0.1", 5, WINDOW)).isTrue();
	}

	@Test
	void chanKhiVuotNguong() {
		when(values.increment(anyString())).thenReturn(6L);

		assertThat(limiter.tryConsume("login:ip", "10.0.0.1", 5, WINDOW)).isFalse();
	}

	@Test
	void datHanSongNgayOLanDemDauTien() {
		when(values.increment(anyString())).thenReturn(1L);

		limiter.tryConsume("user", "abc", 10, WINDOW);

		// Không đặt hạn sống thì khoá nằm lại mãi và người dùng bị chặn vĩnh viễn.
		verify(redis).expire(anyString(), any(Duration.class));
	}

	@Test
	void khongDatLaiHanSongOCacLanSau() {
		when(values.increment(anyString())).thenReturn(4L);

		limiter.tryConsume("user", "abc", 10, WINDOW);

		// Đặt lại mỗi lần gọi sẽ biến cửa sổ cố định thành cửa sổ trượt vô hạn:
		// người gọi liên tục sẽ không bao giờ được thả ra.
		verify(redis, never()).expire(anyString(), any(Duration.class));
	}

	@Test
	void demRiengTungDoiTuong() {
		when(values.increment("rl:login:ip:10.0.0.1:" + windowIndex())).thenReturn(6L);
		when(values.increment("rl:login:ip:10.0.0.2:" + windowIndex())).thenReturn(1L);

		assertThat(limiter.tryConsume("login:ip", "10.0.0.1", 5, WINDOW)).isFalse();
		assertThat(limiter.tryConsume("login:ip", "10.0.0.2", 5, WINDOW)).isTrue();
	}

	@Test
	void demRiengTungNhom() {
		when(values.increment("rl:login:ip:1.1.1.1:" + windowIndex())).thenReturn(6L);
		when(values.increment("rl:share:ip:1.1.1.1:" + windowIndex())).thenReturn(1L);

		assertThat(limiter.tryConsume("login:ip", "1.1.1.1", 5, WINDOW)).isFalse();
		assertThat(limiter.tryConsume("share:ip", "1.1.1.1", 5, WINDOW)).isTrue();
	}

	@Test
	void redisHongThiChoQuaChuKhongChanHocSinh() {
		when(values.increment(anyString())).thenThrow(new QueryTimeoutException("Redis im lặng"));

		// Rate limit chỉ là lớp bảo vệ phụ. Để nó làm sập tiết học khi Redis
		// trục trặc là đánh đổi sai.
		assertThat(limiter.tryConsume("user", "abc", 1, WINDOW)).isTrue();
	}

	private static long windowIndex() {
		return System.currentTimeMillis() / WINDOW.toMillis();
	}
}
