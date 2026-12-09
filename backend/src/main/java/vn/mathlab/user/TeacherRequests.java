package vn.mathlab.user;

import java.util.List;
import java.util.UUID;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import vn.mathlab.common.ApiErrorType;
import vn.mathlab.common.ApiException;
import vn.mathlab.common.FieldError;

@Service
public class TeacherRequests {
    public record Review(String status, String reason) {}
    record Applicant(UUID id, String fullName, String email, String school) {}

    private final JdbcTemplate jdbc;

    TeacherRequests(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    public void submit(UUID userId, String school) {
        if (school == null || school.isBlank()) {
            throw new ApiException(ApiErrorType.VALIDATION_FAILED, HttpStatus.BAD_REQUEST,
                    "Vui lòng nhập tên trường.", List.of(new FieldError("school", "Vui lòng nhập tên trường.")));
        }
        jdbc.update("INSERT INTO teacher_requests (user_id, school) VALUES (?, ?)", userId, school.strip());
    }

    public Review find(UUID userId) {
        return jdbc.query("SELECT status, reason FROM teacher_requests WHERE user_id = ?",
                rs -> rs.next() ? new Review(rs.getString("status"), rs.getString("reason")) : null, userId);
    }

    List<Applicant> pending() {
        return jdbc.query("""
                SELECT u.id, u.full_name, u.email, r.school
                FROM teacher_requests r JOIN users u ON r.user_id = u.id
                WHERE r.status = 'PENDING' ORDER BY r.requested_at, u.id
                """, (rs, row) -> new Applicant(rs.getObject("id", UUID.class), rs.getString("full_name"),
                        rs.getString("email"), rs.getString("school")));
    }

    @Transactional
    public void decide(UUID userId, UUID reviewer, boolean approve, String reason) {
        if (!approve && (reason == null || reason.isBlank())) {
            throw new ApiException(ApiErrorType.VALIDATION_FAILED, HttpStatus.BAD_REQUEST, "Vui lòng ghi lý do từ chối.");
        }
        int changed = jdbc.update("""
                UPDATE teacher_requests SET status = ?, reason = ?, reviewed_by = ?, reviewed_at = now()
                WHERE user_id = ? AND status = 'PENDING'
                """, approve ? "APPROVED" : "REJECTED", approve ? null : reason.strip(), reviewer, userId);
        if (changed == 0) {
            throw new ApiException(ApiErrorType.CONFLICT, HttpStatus.CONFLICT, "Yêu cầu này không còn chờ duyệt.");
        }
        if (approve && jdbc.update("UPDATE users SET role = 'TEACHER', updated_at = now() WHERE id = ? AND role = 'STUDENT' AND active", userId) != 1) {
            throw new ApiException(ApiErrorType.CONFLICT, HttpStatus.CONFLICT, "Vai trò hoặc trạng thái tài khoản đã thay đổi.");
        }
    }
}
