package vn.mathlab.common;

import java.net.URI;

/**
 * Danh mục mã lỗi của MathLab VN, ứng với trường {@code type} của RFC 7807.
 *
 * <p>Dùng enum thay vì chuỗi rời rạc để client (và tài liệu OpenAPI) có một
 * danh sách lỗi đóng, kiểm tra được lúc biên dịch.
 */
public enum ApiErrorType {

	VALIDATION_FAILED("validation-failed", "Dữ liệu gửi lên không hợp lệ"),
	SPEC_SCHEMA_INVALID("spec-schema-invalid", "Cấu trúc bài thí nghiệm không hợp lệ"),
	RESOURCE_NOT_FOUND("resource-not-found", "Không tìm thấy dữ liệu"),
	EMAIL_ALREADY_USED("email-already-used", "Email đã được đăng ký"),
	INVALID_CREDENTIALS("invalid-credentials", "Email hoặc mật khẩu không đúng"),
	ACCOUNT_DISABLED("account-disabled", "Tài khoản đã bị khoá"),
	UNAUTHENTICATED("unauthenticated", "Cần đăng nhập để tiếp tục"),
	INVALID_REFRESH_TOKEN("invalid-refresh-token", "Phiên đăng nhập không còn hiệu lực"),
	ACCESS_DENIED("access-denied", "Không có quyền thực hiện thao tác này"),
	TOO_MANY_REQUESTS("too-many-requests", "Gọi quá nhiều lần trong thời gian ngắn"),
	CONFLICT("conflict", "Dữ liệu đã bị thay đổi bởi thao tác khác"),
	INTERNAL_ERROR("internal-error", "Lỗi không mong muốn ở máy chủ");

	private static final String BASE = "https://mathlab.vn/errors/";

	private final String slug;
	private final String title;

	ApiErrorType(String slug, String title) {
		this.slug = slug;
		this.title = title;
	}

	public URI type() {
		return URI.create(BASE + slug);
	}

	/** Tiêu đề lỗi bằng tiếng Việt, hiển thị thẳng được cho giáo viên/học sinh. */
	public String title() {
		return title;
	}
}
