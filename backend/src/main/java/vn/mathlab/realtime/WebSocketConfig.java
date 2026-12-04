package vn.mathlab.realtime;

import org.springframework.beans.factory.annotation.Value;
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
	private final String[] allowedOrigins;

	WebSocketConfig(StompAuthInterceptor authInterceptor,
			@Value("${mathlab.realtime.allowed-origins}") String[] allowedOrigins) {
		this.authInterceptor = authInterceptor;
		this.allowedOrigins = allowedOrigins;
	}

	/**
	 * Khai báo rõ các nguồn được phép mở WebSocket.
	 *
	 * <p>Spring mặc định chỉ cho cùng nguồn, và so sánh theo nguồn mà
	 * <em>máy chủ</em> nhìn thấy. Điều đó hỏng ở cả hai môi trường: khi dev,
	 * trình duyệt ở cổng 5173 còn máy chủ ở 8080; khi chạy thật sau nginx, trình
	 * duyệt gửi tên miền công khai còn máy chủ chỉ biết mình là localhost:8080.
	 * Cả hai trường hợp đều bị từ chối 403 ngay ở bước bắt tay.
	 *
	 * <p>Vì vậy danh sách nguồn phải cấu hình được, và khi triển khai thật bắt
	 * buộc đặt {@code MATHLAB_ALLOWED_ORIGINS} thành tên miền của trường.
	 */
	@Override
	public void registerStompEndpoints(StompEndpointRegistry registry) {
		registry.addEndpoint("/ws").setAllowedOriginPatterns(allowedOrigins);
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
