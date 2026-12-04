package vn.mathlab.realtime;

import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.modulith.events.ApplicationModuleListener;
import org.springframework.stereotype.Component;
import vn.mathlab.realtime.RealtimeDtos.SubmissionNotice;
import vn.mathlab.submission.SubmissionCreatedEvent;

/**
 * Báo cho màn hình giáo viên biết có bài vừa nộp (ADR-0004 §2.4).
 *
 * <p>{@code @ApplicationModuleListener} chạy <strong>sau khi giao dịch đã
 * commit</strong> và chạy bất đồng bộ. Hai tính chất này đều cần thiết:
 * <ul>
 *   <li>Sau commit: không bao giờ báo "có bài mới" cho một bài nộp bị cuốn
 *       ngược, và lúc giáo viên tải lại thì bài đã nằm trong database.</li>
 *   <li>Bất đồng bộ: WebSocket chậm hay màn hình giáo viên đã đóng cũng không
 *       làm chậm thao tác nộp bài của học sinh.</li>
 * </ul>
 *
 * <p>Không gửi kèm con số: bộ đếm trong bộ nhớ sẽ về 0 mỗi khi máy chủ khởi động
 * lại và lệch với database. Ai được nghe kênh này do {@link StompAuthInterceptor} quyết định.
 */
@Component
class SubmissionStatsBroadcaster {

	static final String TOPIC = "/topic/assignments/%s/submissions";

	private final SimpMessagingTemplate messaging;

	SubmissionStatsBroadcaster(SimpMessagingTemplate messaging) {
		this.messaging = messaging;
	}

	@ApplicationModuleListener
	void onSubmissionCreated(SubmissionCreatedEvent event) {
		messaging.convertAndSend(TOPIC.formatted(event.assignmentId()),
				new SubmissionNotice(event.assignmentId()));
	}
}
