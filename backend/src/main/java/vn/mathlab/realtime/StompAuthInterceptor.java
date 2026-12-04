package vn.mathlab.realtime;

import java.util.List;
import java.util.UUID;
import java.util.regex.Matcher;
import java.util.regex.Pattern;
import org.springframework.messaging.Message;
import org.springframework.messaging.MessageChannel;
import org.springframework.messaging.simp.stomp.StompCommand;
import org.springframework.messaging.simp.stomp.StompHeaderAccessor;
import org.springframework.messaging.support.ChannelInterceptor;
import org.springframework.messaging.support.MessageHeaderAccessor;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.GrantedAuthority;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.security.oauth2.jwt.JwtDecoder;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.oauth2.jwt.JwtException;
import org.springframework.security.oauth2.server.resource.authentication.JwtAuthenticationToken;
import org.springframework.stereotype.Component;
import vn.mathlab.assignment.AssignmentAccess;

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
 *
 * <p>Đăng nhập rồi vẫn chưa đủ: ở khung SUBSCRIBE, kênh nộp bài của một bài đã giao
 * chỉ dành cho giáo viên của lớp đó. Broker đơn giản của Spring không tự kiểm tra
 * quyền, ai biết tên kênh cũng nghe được nếu thiếu bước này.
 */
@Component
class StompAuthInterceptor implements ChannelInterceptor {

	/** Tên claim chứa vai trò, khớp với access token do module auth phát hành. */
	private static final String ROLE_CLAIM = "role";

	/** Kênh báo bài nộp: {@code /topic/assignments/<uuid>/submissions}. */
	private static final Pattern SUBMISSION_TOPIC =
			Pattern.compile("^/topic/assignments/([0-9a-fA-F-]{36})/submissions$");

	private final JwtDecoder jwtDecoder;
	private final AssignmentAccess assignmentAccess;

	StompAuthInterceptor(JwtDecoder jwtDecoder, AssignmentAccess assignmentAccess) {
		this.jwtDecoder = jwtDecoder;
		this.assignmentAccess = assignmentAccess;
	}

	@Override
	public Message<?> preSend(Message<?> message, MessageChannel channel) {
		StompHeaderAccessor accessor =
				MessageHeaderAccessor.getAccessor(message, StompHeaderAccessor.class);
		if (accessor == null) {
			return message;
		}
		if (StompCommand.CONNECT.equals(accessor.getCommand())) {
			Jwt jwt = decode(accessor.getNativeHeader("Authorization"));
			accessor.setUser(toAuthentication(jwt));
		}
		else if (StompCommand.SUBSCRIBE.equals(accessor.getCommand())) {
			checkSubscription(accessor.getDestination(), (Authentication) accessor.getUser());
		}
		return message;
	}

	private void checkSubscription(String destination, Authentication user) {
		String target = destination == null ? "" : destination;
		if (!target.startsWith("/topic/assignments/")) {
			return;
		}
		Matcher topic = SUBMISSION_TOPIC.matcher(target);
		if (!topic.matches() || user == null) {
			throw new AccessDeniedException("Không nghe được kênh này.");
		}
		// AssignmentAccess đọc người dùng từ SecurityContext như với HTTP. Luồng xử lý
		// WebSocket không tự có context đó, nên đặt vào rồi dọn ngay sau khi kiểm tra.
		SecurityContextHolder.getContext().setAuthentication(user);
		try {
			if (!assignmentAccess.canManage(UUID.fromString(topic.group(1)))) {
				throw new AccessDeniedException("Chỉ giáo viên của lớp mới theo dõi được bài nộp.");
			}
		}
		finally {
			SecurityContextHolder.clearContext();
		}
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
		// Principal là chính JWT, giống yêu cầu HTTP, để CurrentUser đọc được.
		// getName() trả về subject, tức UUID người dùng, cho @MessageMapping.
		return new JwtAuthenticationToken(jwt, authorities, jwt.getSubject());
	}
}
