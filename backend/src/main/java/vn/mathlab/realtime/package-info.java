/**
 * Trình chiếu đồng bộ và thống kê nộp bài thời gian thực qua WebSocket STOMP
 * (ADR-0004 §2.4).
 *
 * <p>Phụ thuộc vào {@code submission} chỉ để nghe {@code SubmissionCreatedEvent}
 * — sự kiện là API công khai của module đó. Chiều ngược lại không tồn tại:
 * {@code submission} hoàn toàn không biết WebSocket là gì.
 *
 * <p>Phụ thuộc vào {@code assignment} để kiểm tra ai được nghe kênh bài nộp của
 * một bài đã giao.
 *
 * <p>Phụ thuộc vào {@code experiment} để lấy đề qua
 * {@code ExperimentCatalog.specWithoutAnswers}: học sinh vào xem trình chiếu
 * phải thấy được bài, nhưng tuyệt đối không được thấy đáp án.
 */
@org.springframework.modulith.ApplicationModule(
		displayName = "Trình chiếu thời gian thực",
		allowedDependencies = { "common", "auth", "submission", "experiment", "assignment" })
package vn.mathlab.realtime;
