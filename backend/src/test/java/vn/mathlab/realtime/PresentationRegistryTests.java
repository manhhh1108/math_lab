package vn.mathlab.realtime;

import static org.assertj.core.api.Assertions.assertThat;

import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.time.ZoneId;
import java.time.ZoneOffset;
import java.util.UUID;
import java.util.stream.IntStream;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

/** Sổ phiên trình chiếu (ADR-0004 §2.4). */
class PresentationRegistryTests {

	private static final UUID CO_LAN = UUID.randomUUID();
	private static final UUID THAY_NAM = UUID.randomUUID();
	private static final UUID BAI = UUID.randomUUID();

	/** Đồng hồ tua được, để kiểm tra phiên bỏ quên có tự hết hạn không. */
	private static final class TuaDuocClock extends Clock {

		private Instant now = Instant.parse("2026-12-04T08:00:00Z");

		@Override
		public Instant instant() {
			return now;
		}

		@Override
		public ZoneId getZone() {
			return ZoneOffset.UTC;
		}

		@Override
		public Clock withZone(ZoneId zone) {
			return this;
		}

		void tua(Duration khoang) {
			now = now.plus(khoang);
		}
	}

	private TuaDuocClock clock;
	private PresentationRegistry registry;

	@BeforeEach
	void setUp() {
		clock = new TuaDuocClock();
		registry = new PresentationRegistry(clock);
	}

	@Test
	void maPhienTranhCacKyTuDeDocNham() {
		String code = registry.open(CO_LAN, BAI);

		assertThat(code).hasSize(6);
		// Mã này được giáo viên đọc to cho cả lớp chứ không phải sao chép, nên
		// 0/O và 1/I/L bị loại khỏi bảng chữ cái.
		assertThat(code).doesNotContain("0").doesNotContain("O")
				.doesNotContain("1").doesNotContain("I").doesNotContain("L");
	}

	@Test
	void moiPhienMotMaKhacNhau() {
		var codes = IntStream.range(0, 200).mapToObj(i -> registry.open(CO_LAN, BAI)).toList();

		assertThat(codes).doesNotHaveDuplicates();
	}

	@Test
	void traCuuDuocBaiDangTrinhChieu() {
		String code = registry.open(CO_LAN, BAI);

		assertThat(registry.find(code)).get()
				.extracting(PresentationRegistry.Session::experimentVersionId)
				.isEqualTo(BAI);
	}

	@Test
	void hocSinhGoMaChuThuongVanVaoDuoc() {
		String code = registry.open(CO_LAN, BAI);

		// Học sinh gõ lại mã nghe được, không ai gõ đúng hoa thường.
		assertThat(registry.find(code.toLowerCase(java.util.Locale.ROOT))).isPresent();
		assertThat(registry.find("  " + code.toLowerCase(java.util.Locale.ROOT) + " ")).isPresent();
	}

	@Test
	void chiChuPhienMoiDuocDieuKhien() {
		String code = registry.open(CO_LAN, BAI);

		assertThat(registry.isOwner(code, CO_LAN)).isTrue();
		// Một giáo viên khác, hay một học sinh biết mã, đều không được điều khiển
		// màn hình của cả lớp.
		assertThat(registry.isOwner(code, THAY_NAM)).isFalse();
	}

	@Test
	void maKhongTonTaiThiKhongAiLaChuPhien() {
		assertThat(registry.isOwner("ZZZZZZ", CO_LAN)).isFalse();
		assertThat(registry.find("ZZZZZZ")).isEmpty();
	}

	@Test
	void dongPhienThiKhongTraCuuDuocNua() {
		String code = registry.open(CO_LAN, BAI);

		assertThat(registry.close(code)).isPresent();
		assertThat(registry.find(code)).isEmpty();
		assertThat(registry.close(code)).isEmpty();
	}

	@Test
	void phienBoQuenTuHetHanSauMotBuoiHoc() {
		String code = registry.open(CO_LAN, BAI);

		clock.tua(Duration.ofHours(3));
		assertThat(registry.find(code)).describedAs("trong buổi học vẫn còn").isPresent();

		clock.tua(Duration.ofHours(2));
		// Giáo viên quên bấm đóng là chuyện thường; phiên phải tự biến mất chứ
		// không nằm lại trong bộ nhớ đến khi khởi động lại máy chủ.
		assertThat(registry.find(code)).isEmpty();
		assertThat(registry.activeCount()).isZero();
	}
}
