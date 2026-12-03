package vn.mathlab.common;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;

/**
 * Bộ băm mật khẩu dùng chung.
 *
 * <p>Đặt ở {@code common} (module OPEN) chứ không ở {@code auth}, vì chính
 * module {@code user} mới là nơi băm và đối chiếu mật khẩu — chuỗi băm không
 * bao giờ rời khỏi module đó. Nếu để bean ở {@code auth} thì {@code user} sẽ
 * phải phụ thuộc ngược vào {@code auth}, phá ranh giới đã khai báo.
 *
 * <p>BCrypt với độ mạnh 12: chậm có chủ đích để chống dò mật khẩu hàng loạt,
 * vẫn đủ nhanh cho một lớp 45 học sinh đăng nhập đầu giờ.
 */
@Configuration
class PasswordConfig {

	@Bean
	PasswordEncoder passwordEncoder() {
		return new BCryptPasswordEncoder(12);
	}
}
