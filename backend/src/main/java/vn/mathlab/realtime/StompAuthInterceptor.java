package vn.mathlab.realtime;

import java.util.List;
import java.util.UUID;
import org.springframework.messaging.Message;
import org.springframework.messaging.MessageChannel;
import org.springframework.messaging.simp.stomp.StompCommand;
import org.springframework.messaging.simp.stomp.StompHeaderAccessor;
import org.springframework.messaging.support.ChannelInterceptor;
import org.springframework.messaging.support.MessageHeaderAccessor;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.GrantedAuthority;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.security.oauth2.jwt.JwtDecoder;
import org.springframework.security.oauth2.jwt.JwtException;
import org.springframework.stereotype.Component;

/**
 * Xác thực người dùng ngay ở khung STOMP CONNECT.
 *
 * <p>WebSocket không gửi header trên từng tin nhắn như HTTP, nên danh tính phải
 * được xác lập đúng một lần lúc bắt tay rồi gắn vào phiên. Trình duyệt lại không
 * cho đặt header HTTP khi mở WebSocket, vì vậy access token đi trong header của
 * khung CONNECT — đây là cách làm chuẩn với STOMP.
 *
 * <p>Token sai hoặc thiếu thì CONNECT bị từ chối ngay, kết nối không bao giờ
 * được thiết lập.
 */
@Component
class StompAuthInterceptor implements ChannelInterceptor {

	/** Tên claim chứa vai trò, khớp với access token do module auth phát hành. */
	private static final String ROLE_CLAIM = "role";

	private final JwtDecoder jwtDecoder;

	StompAuthInterceptor(JwtDecoder jwtDecoder) {
		this.jwtDecoder = jwtDecoder;
	}

	@Override
	public Message<?> preSend(Message<?> message, MessageChannel channel) {
		StompHeaderAccessor accessor =
				MessageHeaderAccessor.getAccessor(message, StompHeaderAccessor.class);
		if (accessor == null || !StompCommand.CONNECT.equals(accessor.getCommand())) {
			return message;
		}

		Jwt jwt = decode(accessor.getNativeHeader("Authorization"));
		accessor.setUser(toAuthentication(jwt));
		return message;
	}

	private Jwt decode(List<String> authorization) {
		if (authorization == null || authorization.isEmpty()) {
			throw new IllegalArgumentException("Thiếu access token khi mở kết nối trình chiếu.");
		}
		String header = authorization.getFirst();
		if (header == null || !header.startsWith("Bearer ")) {
			throw new IllegalArgumentException("Access token phải ở dạng Bearer.");
		}
		try {
			return jwtDecoder.decode(header.substring("Bearer ".length()).trim());
		}
		catch (JwtException exception) {
			throw new IllegalArgumentException("Access token không hợp lệ.", exception);
		}
	}

	private static Authentication toAuthentication(Jwt jwt) {
		String role = jwt.getClaimAsString(ROLE_CLAIM);
		List<GrantedAuthority> authorities = role == null || role.isBlank() ? List.of()
				: List.of(new SimpleGrantedAuthority("ROLE_" + role));
		// Principal mang chính UUID người dùng để @MessageMapping đọc được ngay.
		return new UsernamePasswordAuthenticationToken(UUID.fromString(jwt.getSubject()), null,
				authorities);
	}
}
