package vn.mathlab.realtime;

import org.springframework.context.annotation.Configuration;
import org.springframework.messaging.simp.config.MessageBrokerRegistry;
import org.springframework.web.socket.config.annotation.EnableWebSocketMessageBroker;
import org.springframework.web.socket.config.annotation.StompEndpointRegistry;
import org.springframework.web.socket.config.annotation.WebSocketMessageBrokerConfigurer;

/**
 * Kênh WebSocket STOMP cho trình chiếu đồng bộ (ADR-0004 §2.4).
 *
 * <p>Dùng broker đơn giản trong bộ nhớ, không gắn RabbitMQ hay ActiveMQ: toàn hệ
 * thống là một tiến trình duy nhất (ADR-0003), thêm một message broker riêng chỉ
 * làm nặng khâu vận hành ở trường mà không giải quyết vấn đề nào đang có.
 *
 * <p>Không bật SockJS: trình duyệt nào cũng hỗ trợ WebSocket từ lâu, mà SockJS
 * kéo theo một thư viện khá nặng ở phía client — đi ngược mục tiêu nhẹ cho máy
 * phòng tin học.
 */
@Configuration
@EnableWebSocketMessageBroker
class WebSocketConfig implements WebSocketMessageBrokerConfigurer {

	private final StompAuthInterceptor authInterceptor;

	WebSocketConfig(StompAuthInterceptor authInterceptor) {
		this.authInterceptor = authInterceptor;
	}

	@Override
	public void registerStompEndpoints(StompEndpointRegistry registry) {
		// Cùng nguồn với trang web (Vite proxy khi dev, nginx khi chạy thật),
		// nên không cần mở CORS cho nguồn khác.
		registry.addEndpoint("/ws");
	}

	@Override
	public void configureMessageBroker(MessageBrokerRegistry registry) {
		registry.enableSimpleBroker("/topic");
		// Mọi thứ client GỬI lên đều đi qua @MessageMapping để kiểm tra quyền.
		// Không bao giờ cho client gửi thẳng vào /topic.
		registry.setApplicationDestinationPrefixes("/app");
	}

	@Override
	public void configureClientInboundChannel(
			org.springframework.messaging.simp.config.ChannelRegistration registration) {
		registration.interceptors(authInterceptor);
	}
}
