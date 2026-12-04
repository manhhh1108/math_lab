package vn.mathlab.common;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import java.util.HashMap;
import java.util.Map;
import org.junit.jupiter.api.Test;
import org.springframework.mock.env.MockEnvironment;

class ProductionGuardTests {

	/** Cấu hình y như khi chạy thử trên máy cá nhân. */
	private static Map<String, String> defaults() {
		Map<String, String> settings = new HashMap<>();
		settings.put("mathlab.auth.jwt-secret", ProductionGuard.DEFAULT_JWT_SECRET);
		settings.put("mathlab.auth.teacher-code", "giao-vien");
		settings.put("spring.datasource.password", "mathlab");
		settings.put("mathlab.realtime.allowed-origins", "http://localhost:5173,http://localhost");
		return settings;
	}

	private static MockEnvironment environment(Map<String, String> settings, boolean production) {
		MockEnvironment environment = new MockEnvironment();
		settings.forEach(environment::setProperty);
		environment.setProperty("mathlab.production", String.valueOf(production));
		return environment;
	}

	@Test
	void mayCaNhanVanChayDuocVoiGiaTriMacDinh() {
		new ProductionGuard(environment(defaults(), false));
	}

	@Test
	void chayThatVoiGiaTriMacDinhThiTuChoiKhoiDongVaNeuDuMoiLoi() {
		assertThatThrownBy(() -> new ProductionGuard(environment(defaults(), true)))
				.isInstanceOf(IllegalStateException.class)
				.hasMessageContaining("MATHLAB_JWT_SECRET")
				.hasMessageContaining("MATHLAB_TEACHER_CODE")
				.hasMessageContaining("MATHLAB_DB_PASSWORD")
				.hasMessageContaining("MATHLAB_ALLOWED_ORIGINS");
	}

	@Test
	void chayThatVoiCauHinhDaDoiThiKhoiDongBinhThuong() {
		Map<String, String> settings = defaults();
		settings.put("mathlab.auth.jwt-secret", "mot-khoa-ngau-nhien-dai-hon-32-ky-tu-0123456789");
		settings.put("mathlab.auth.teacher-code", "");
		settings.put("spring.datasource.password", "mat-khau-rieng");
		settings.put("mathlab.realtime.allowed-origins", "https://toan.truong.edu.vn");

		new ProductionGuard(environment(settings, true));

		assertThat(ProductionGuard.problems(environment(settings, true))).isEmpty();
	}
}
