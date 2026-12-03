package vn.mathlab;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;

/**
 * Điểm khởi động của Modular Monolith MathLab VN (ADR-0003).
 *
 * <p>Toàn bộ hệ thống đóng gói thành đúng một file {@code .jar}: dễ triển khai
 * trong phòng máy nhà trường, dễ gỡ lỗi, mà ranh giới giữa 9 module nghiệp vụ
 * vẫn được ArchUnit (qua Spring Modulith) canh gác tự động trong test.
 */
@SpringBootApplication
public class MathLabApplication {

	public static void main(String[] args) {
		SpringApplication.run(MathLabApplication.class, args);
	}
}
