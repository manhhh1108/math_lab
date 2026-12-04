package vn.mathlab.realtime;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import java.security.Principal;
import java.util.UUID;
import org.springframework.http.HttpStatus;
import org.springframework.messaging.handler.annotation.DestinationVariable;
import org.springframework.messaging.handler.annotation.MessageMapping;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import vn.mathlab.common.ApiErrorType;
import vn.mathlab.common.ApiException;
import vn.mathlab.common.CurrentUser;
import vn.mathlab.experiment.ExperimentCatalog;
import vn.mathlab.realtime.RealtimeDtos.JoinResponse;
import vn.mathlab.realtime.RealtimeDtos.OpenSessionRequest;
import vn.mathlab.realtime.RealtimeDtos.ParameterUpdate;
import vn.mathlab.realtime.RealtimeDtos.SessionResponse;

/**
 * Mở, đóng và điều khiển một phiên trình chiếu (ADR-0004 §2.4).
 *
 * <p>Phần REST để mở/đóng phiên, phần STOMP để đẩy tham số theo thời gian thực.
 */
@RestController
@RequestMapping("/api/presentations")
@Tag(name = "Trình chiếu")
class PresentationController {

	private final PresentationRegistry registry;
	private final SimpMessagingTemplate messaging;
	private final CurrentUser currentUser;
	private final ExperimentCatalog experiments;

	PresentationController(PresentationRegistry registry, SimpMessagingTemplate messaging,
			CurrentUser currentUser, ExperimentCatalog experiments) {
		this.registry = registry;
		this.messaging = messaging;
		this.currentUser = currentUser;
		this.experiments = experiments;
	}

	@PostMapping
	@ResponseStatus(HttpStatus.CREATED)
	@PreAuthorize("hasAnyRole('TEACHER', 'ADMIN')")
	/**
	 * Mở phiên trình chiếu cho một bài.
	 *
	 * <p>Máy chủ tự ghim <strong>phiên bản hiện hành</strong> của bài, đúng theo
	 * cách giao bài cho lớp (ADR-0004 §2.1): giáo viên sửa bài giữa buổi cũng
	 * không làm màn hình cả lớp nhảy sang đề khác.
	 *
	 * <p>{@code currentVersion} đã tự kiểm tra quyền đọc và trả 404 nếu không
	 * được xem, nên không cần kiểm tra quyền thêm ở đây.
	 */
	@Operation(summary = "Mở một phiên trình chiếu, trả về mã cho cả lớp vào theo")
	SessionResponse open(@Valid @RequestBody OpenSessionRequest request) {
		UUID versionId = experiments.currentVersion(request.experimentId()).versionId();
		return new SessionResponse(registry.open(currentUser.requireId(), versionId), versionId);
	}

	/**
	 * Học sinh tra mã để vào xem.
	 *
	 * <p>Trả luôn đề bài đã <strong>lọc bỏ đáp án</strong>: biết mã phiên là đủ
	 * để xem giáo viên giảng, nhưng không bao giờ là đủ để thấy đáp án.
	 */
	@GetMapping("/{code}")
	@Operation(summary = "Học sinh tra mã để vào xem phiên trình chiếu")
	JoinResponse lookup(@PathVariable String code) {
		return registry.find(code)
				.map(session -> new JoinResponse(code.toUpperCase(java.util.Locale.ROOT),
						session.experimentVersionId(),
						experiments.specWithoutAnswers(session.experimentVersionId())))
				.orElseThrow(() -> ApiException.notFound(
						"Không có phiên trình chiếu nào với mã " + code + "."));
	}

	@DeleteMapping("/{code}")
	@ResponseStatus(HttpStatus.NO_CONTENT)
	@PreAuthorize("hasAnyRole('TEACHER', 'ADMIN')")
	@Operation(summary = "Đóng phiên trình chiếu")
	void close(@PathVariable String code) {
		requireOwner(code, currentUser.requireId());
		registry.close(code);
	}

	/**
	 * Giáo viên đẩy giá trị thanh trượt xuống cả lớp.
	 *
	 * <p>Kiểm tra quyền ở <strong>từng gói tin</strong> chứ không chỉ lúc mở
	 * phiên: STOMP cho phép client gửi tới bất kỳ đích nào, nên nếu chỉ tin vào
	 * lần kiểm tra đầu thì một học sinh biết mã phiên có thể tự điều khiển màn
	 * hình của cả lớp.
	 *
	 * @param code      mã phiên lấy từ đường đích
	 * @param update    gói tham số
	 * @param principal người gửi, do {@link StompAuthInterceptor} gắn vào lúc CONNECT
	 */
	@MessageMapping("/presentations/{code}")
	void broadcast(@DestinationVariable String code, ParameterUpdate update,
			Principal principal) {
		UUID sender = UUID.fromString(principal.getName());
		requireOwner(code, sender);
		messaging.convertAndSend("/topic/presentations/" + code.toUpperCase(java.util.Locale.ROOT),
				update);
	}

	private void requireOwner(String code, UUID userId) {
		if (!registry.isOwner(code, userId)) {
			throw new ApiException(ApiErrorType.ACCESS_DENIED, HttpStatus.FORBIDDEN,
					"Chỉ giáo viên mở phiên mới được điều khiển màn hình trình chiếu.");
		}
	}
}
