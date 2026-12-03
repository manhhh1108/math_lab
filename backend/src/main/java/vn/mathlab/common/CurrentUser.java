package vn.mathlab.common;

import java.util.Optional;
import java.util.UUID;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.stereotype.Component;

/**
 * Đọc người dùng đang đăng nhập từ {@code SecurityContext}.
 *
 * <p>Đặt ở {@code common} thay vì {@code auth} là có chủ đích: các module nghiệp
 * vụ như {@code experiment} cần biết "ai đang thao tác" nhưng
 * <strong>không</strong> được phép phụ thuộc vào module {@code auth} (xem
 * {@code allowedDependencies} trong các {@code package-info.java}). Spring
 * Security là hạ tầng dùng chung, không phải một module nghiệp vụ.
 */
@Component
public class CurrentUser {

	/**
	 * @return định danh người dùng đang đăng nhập, rỗng nếu là khách
	 */
	public Optional<UUID> id() {
		Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
		if (authentication == null || !authentication.isAuthenticated()) {
			return Optional.empty();
		}
		if (authentication.getPrincipal() instanceof Jwt jwt) {
			return Optional.of(UUID.fromString(jwt.getSubject()));
		}
		return Optional.empty();
	}

	/**
	 * @return định danh người dùng đang đăng nhập
	 * @throws ApiException 401 nếu chưa đăng nhập
	 */
	public UUID requireId() {
		return id().orElseThrow(() -> new ApiException(ApiErrorType.UNAUTHENTICATED,
				HttpStatus.UNAUTHORIZED, "Vui lòng đăng nhập để tiếp tục."));
	}
}
