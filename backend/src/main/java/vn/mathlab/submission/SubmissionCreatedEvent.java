package vn.mathlab.submission;

import java.time.Instant;
import java.util.UUID;

/**
 * Một bài vừa được nộp và chấm xong.
 *
 * <p>Sự kiện là <strong>API công khai</strong> của module {@code submission}
 * (ADR-0003 §2.2). Nhờ nó, màn hình theo dõi thời gian thực của giáo viên
 * (module {@code realtime}) biết được có bài mới mà module {@code submission}
 * không cần biết WebSocket là gì — hai module không khoá cứng vào nhau.
 *
 * @param assignmentId      bài tập được nộp
 * @param studentId         học sinh nộp bài
 * @param predictionCorrect dự đoán ban đầu có đúng không; {@code null} nếu chưa chấm được
 * @param submittedAt       thời điểm nộp
 */
public record SubmissionCreatedEvent(UUID assignmentId, UUID studentId,
		Boolean predictionCorrect, Instant submittedAt) {
}
