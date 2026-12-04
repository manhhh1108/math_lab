/**
 * Trình chiếu đồng bộ và thống kê nộp bài thời gian thực qua WebSocket STOMP
 * (ADR-0004 §2.4).
 *
 * <p>Phụ thuộc vào {@code submission} chỉ để nghe {@code SubmissionCreatedEvent}
 * — sự kiện là API công khai của module đó. Chiều ngược lại không tồn tại:
 * {@code submission} hoàn toàn không biết WebSocket là gì.
 */
@org.springframework.modulith.ApplicationModule(
		displayName = "Trình chiếu thời gian thực",
		allowedDependencies = { "common", "auth", "submission" })
package vn.mathlab.realtime;
