package vn.mathlab.common;

import io.swagger.v3.oas.models.OpenAPI;
import io.swagger.v3.oas.models.info.Contact;
import io.swagger.v3.oas.models.info.Info;
import io.swagger.v3.oas.models.info.License;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

/**
 * Đặc tả OpenAPI 3.1 sinh tự động từ {@code record} DTO và {@code @RestController}
 * (ADR-0001 §2.3).
 *
 * <p>Frontend dùng chính file {@code /api/openapi.json} này để sinh TypeScript
 * client an toàn kiểu, nên mô tả API ở đây là hợp đồng thật chứ không phải
 * tài liệu viết tay dễ lạc hậu.
 */
@Configuration
class OpenApiConfig {

	@Bean
	OpenAPI mathLabOpenApi() {
		return new OpenAPI().info(new Info()
				.title("MathLab VN API")
				.version("0.1.0")
				.description("""
						API của Phòng thí nghiệm Toán học Trực tuyến MathLab VN \
						dành cho học sinh THCS (Toán 6–9, CTGDPT 2018).

						Mọi lỗi đều trả về theo chuẩn RFC 7807 (ProblemDetail) \
						kèm danh sách lỗi theo từng trường bằng tiếng Việt.""")
				.contact(new Contact().name("Dự án KHKT MathLab VN"))
				.license(new License().name("MIT")));
	}
}
