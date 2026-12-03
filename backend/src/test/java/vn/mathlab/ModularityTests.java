package vn.mathlab;

import org.junit.jupiter.api.Test;
import org.springframework.modulith.core.ApplicationModules;
import org.springframework.modulith.docs.Documenter;

/**
 * Hàng rào kiến trúc tự động (ADR-0003 §2.2).
 *
 * <p>Chỉ một bài test, nhưng ArchUnit bên dưới sẽ làm gãy build ngay khi ai đó
 * phá ranh giới module — ví dụ {@code submission} gọi thẳng
 * {@code ExperimentRepository} nội bộ của {@code experiment}, hoặc tạo ra phụ
 * thuộc vòng giữa hai module.
 */
class ModularityTests {

	static final ApplicationModules MODULES = ApplicationModules.of(MathLabApplication.class);

	@Test
	void cacModuleTuanThuRanhGioiDaKhaiBao() {
		MODULES.verify();
	}

	/**
	 * Sinh sơ đồ thành phần C4/PlantUML và bảng mô tả module từ chính mã nguồn,
	 * đưa vào {@code target/spring-modulith-docs} để dùng trong hồ sơ KHKT.
	 */
	@Test
	void sinhTaiLieuKienTrucTuMaNguon() {
		new Documenter(MODULES)
				.writeModulesAsPlantUml()
				.writeIndividualModulesAsPlantUml()
				.writeModuleCanvases();
	}
}
