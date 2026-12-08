package vn.mathlab.user;

import java.util.UUID;

/**
 * Mật khẩu của một tài khoản vừa được cấp lại.
 *
 * <p>Module {@code auth} nghe sự kiện này để thu hồi mọi phiên đang mở, thay vì module
 * {@code user} gọi ngược sang {@code auth} – giữ đúng chiều phụ thuộc giữa các module
 * (ADR-0003 §2.2).
 *
 * @param userId tài khoản vừa đổi mật khẩu
 */
public record PasswordResetEvent(UUID userId) {
}
