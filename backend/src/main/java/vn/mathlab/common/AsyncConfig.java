package vn.mathlab.common;

import org.springframework.context.annotation.Configuration;
import org.springframework.scheduling.annotation.EnableAsync;

/**
 * Bật xử lý bất đồng bộ cho các bộ nghe sự kiện miền.
 *
 * <p>Cần thiết vì {@code @ApplicationModuleListener} của Spring Modulith đã bao
 * sẵn {@code @Async}: thiếu {@code @EnableAsync} thì annotation đó âm thầm chạy
 * đồng bộ, và một WebSocket chậm sẽ kéo theo cả thao tác nộp bài của học sinh.
 *
 * <p>Nhờ {@code spring.threads.virtual.enabled=true} (ADR-0003 §2.3), Spring
 * Boot dùng luồng ảo Java 21 cho executor này nên không phải nuôi thêm một
 * nhóm luồng nền tảng.
 */
@Configuration
@EnableAsync
class AsyncConfig {
}
