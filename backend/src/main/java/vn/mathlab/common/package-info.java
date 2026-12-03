/**
 * Hạ tầng dùng chung: chuẩn lỗi RFC 7807, cấu hình OpenAPI, phân trang, auditing.
 *
 * <p>Khai báo {@code Type.OPEN} vì đây là module nền: mọi module nghiệp vụ đều
 * được phép dùng trực tiếp các lớp bên trong mà không cần qua Facade.
 */
@org.springframework.modulith.ApplicationModule(
		type = org.springframework.modulith.ApplicationModule.Type.OPEN,
		displayName = "Hạ tầng dùng chung")
package vn.mathlab.common;
