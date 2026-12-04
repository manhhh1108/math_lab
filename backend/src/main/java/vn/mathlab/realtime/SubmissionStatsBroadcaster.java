package vn.mathlab.realtime;

import java.util.Map;
import java.util.UUID;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.atomic.AtomicLong;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.modulith.events.ApplicationModuleListener;
import org.springframework.stereotype.Component;
import vn.mathlab.realtime.RealtimeDtos.SubmissionStats;
import vn.mathlab.submission.SubmissionCreatedEvent;

/**
 * Đẩy số bài vừa nộp lên màn hình theo dõi của giáo viên (ADR-0004 §2.4).
 *
 * <p>{@code @ApplicationModuleListener} chạy <strong>sau khi giao dịch đã
 * commit</strong> và chạy bất đồng bộ. Hai tính chất này đều cần thiết:
 * <ul>
 *   <li>Sau commit: không bao giờ báo "có bài mới" cho một bài nộp bị cuốn
 *       ngược vì lỗi ở bước sau.</li>
 *   <li>Bất đồng bộ: WebSocket chậm hay màn hình giáo viên đã đóng cũng không
 *       làm chậm thao tác nộp bài của học sinh.</li>
 * </ul>
 *
 * <p>Bộ đếm nằm trong bộ nhớ và chỉ đếm từ lúc máy chủ khởi động — nó phục vụ
 * màn hình theo dõi trực tiếp trong một tiết học, còn số liệu chính thức vẫn do
 * module {@code analytics} truy vấn từ cơ sở dữ liệu.
 */
@Component
class SubmissionStatsBroadcaster {

	private final SimpMessagingTemplate messaging;
	private final Map<UUID, Counter> counters = new ConcurrentHashMap<>();

	SubmissionStatsBroadcaster(SimpMessagingTemplate messaging) {
		this.messaging = messaging;
	}

	@ApplicationModuleListener
	void onSubmissionCreated(SubmissionCreatedEvent event) {
		Counter counter = counters.computeIfAbsent(event.assignmentId(), key -> new Counter());
		long submitted = counter.submitted().incrementAndGet();
		long right = Boolean.TRUE.equals(event.predictionCorrect())
				? counter.predictedRight().incrementAndGet()
				: counter.predictedRight().get();

		messaging.convertAndSend("/topic/assignments/" + event.assignmentId() + "/stats",
				new SubmissionStats(event.assignmentId(), submitted, right));
	}

	private record Counter(AtomicLong submitted, AtomicLong predictedRight) {
		Counter() {
			this(new AtomicLong(), new AtomicLong());
		}
	}
}
