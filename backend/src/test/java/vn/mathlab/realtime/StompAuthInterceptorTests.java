package vn.mathlab.realtime;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

import java.time.Instant;
import java.util.UUID;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.messaging.Message;
import org.springframework.messaging.MessageChannel;
import org.springframework.messaging.simp.stomp.StompCommand;
import org.springframework.messaging.simp.stomp.StompHeaderAccessor;
import org.springframework.messaging.support.MessageBuilder;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.security.oauth2.jwt.JwtDecoder;
import org.springframework.security.oauth2.server.resource.authentication.JwtAuthenticationToken;
import vn.mathlab.assignment.AssignmentAccess;

class StompAuthInterceptorTests {

	private final UUID teacherId = UUID.randomUUID();
	private final UUID assignmentId = UUID.randomUUID();
	private final MessageChannel channel = mock();
	private StompAuthInterceptor interceptor;

	@BeforeEach
	void setUp() {
		JwtDecoder decoder = mock();
		when(decoder.decode("ok")).thenReturn(Jwt.withTokenValue("ok").header("alg", "HS256")
				.subject(teacherId.toString()).claim("role", "TEACHER")
				.issuedAt(Instant.now()).expiresAt(Instant.now().plusSeconds(60)).build());
		AssignmentAccess access = mock();
		// Trả lời đúng khi và chỉ khi SecurityContext đang mang đúng người dùng.
		when(access.canManage(any())).thenAnswer(call -> {
			var auth = SecurityContextHolder.getContext().getAuthentication();
			return auth != null && auth.getName().equals(teacherId.toString())
					&& call.getArgument(0).equals(assignmentId);
		});
		interceptor = new StompAuthInterceptor(decoder, access);
	}

	private static Message<byte[]> frame(StompHeaderAccessor headers) {
		headers.setLeaveMutable(true);
		return MessageBuilder.createMessage(new byte[0], headers.getMessageHeaders());
	}

	private JwtAuthenticationToken connect() {
		StompHeaderAccessor headers = StompHeaderAccessor.create(StompCommand.CONNECT);
		headers.setNativeHeader("Authorization", "Bearer ok");
		Message<?> sent = interceptor.preSend(frame(headers), channel);
		return (JwtAuthenticationToken) StompHeaderAccessor.wrap(sent).getUser();
	}

	private Message<?> subscribe(String destination) {
		StompHeaderAccessor headers = StompHeaderAccessor.create(StompCommand.SUBSCRIBE);
		headers.setDestination(destination);
		headers.setUser(connect());
		return interceptor.preSend(frame(headers), channel);
	}

	@Test
	void connectGanNguoiDungMaControllerVaCurrentUserDeuDocDuoc() {
		JwtAuthenticationToken user = connect();
		assertThat(user.getName()).isEqualTo(teacherId.toString());
		assertThat(user.getAuthorities()).extracting(Object::toString).containsExactly("ROLE_TEACHER");
	}

	@Test
	void giaoVienCuaLopNgheDuocKenhBaiNop() {
		assertThat(subscribe("/topic/assignments/" + assignmentId + "/submissions")).isNotNull();
		assertThat(SecurityContextHolder.getContext().getAuthentication()).isNull();
	}

	@Test
	void nguoiKhacKhongNgheDuocKenhBaiNop() {
		assertThatThrownBy(() -> subscribe("/topic/assignments/" + UUID.randomUUID() + "/submissions"))
				.isInstanceOf(AccessDeniedException.class);
		assertThatThrownBy(() -> subscribe("/topic/assignments/" + assignmentId + "/khac"))
				.isInstanceOf(AccessDeniedException.class);
		assertThat(SecurityContextHolder.getContext().getAuthentication()).isNull();
	}

	@Test
	void kenhTrinhChieuVanMoChoMoiNguoiDaDangNhap() {
		assertThat(subscribe("/topic/presentations/ABC123")).isNotNull();
	}
}
