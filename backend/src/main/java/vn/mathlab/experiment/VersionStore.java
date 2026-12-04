package vn.mathlab.experiment;

import java.time.Duration;
import java.util.UUID;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.dao.DataAccessException;
import org.springframework.data.redis.core.StringRedisTemplate;
import org.springframework.stereotype.Component;
import tools.jackson.core.JacksonException;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.json.JsonMapper;

/**
 * Đọc nội dung một phiên bản bài theo kiểu <strong>cache-aside</strong>: hỏi Redis
 * trước, không có thì hỏi PostgreSQL rồi chép sang Redis.
 *
 * <p>Phiên bản không bao giờ bị sửa nên cache không thể cũ và không cần xoá. Lớp này
 * không kiểm tra quyền; nơi gọi phải kiểm tra trước, mỗi lần.
 */
@Component
class VersionStore {

	record Content(int number, JsonNode spec) {
	}

	private static final Logger log = LoggerFactory.getLogger(VersionStore.class);
	private static final Duration TIME_TO_LIVE = Duration.ofHours(6);
	private static final JsonMapper MAPPER = new JsonMapper();

	private final ExperimentVersionRepository versions;
	private final StringRedisTemplate redis;

	VersionStore(ExperimentVersionRepository versions, StringRedisTemplate redis) {
		this.versions = versions;
		this.redis = redis;
	}

	Content get(UUID versionId) {
		String key = "mathlab:version:" + versionId;
		try {
			String cached = redis.opsForValue().get(key);
			if (cached != null) {
				return MAPPER.readValue(cached, Content.class);
			}
			Content loaded = load(versionId);
			redis.opsForValue().set(key, MAPPER.writeValueAsString(loaded), TIME_TO_LIVE);
			return loaded;
		}
		catch (DataAccessException | JacksonException exception) {
			// Redis chỉ để chạy nhanh hơn: hỏng thì học sinh vẫn phải mở được bài.
			log.warn("Không dùng được cache Redis: {}", exception.getMessage());
			return load(versionId);
		}
	}

	private Content load(UUID versionId) {
		ExperimentVersion version = versions.findById(versionId).orElseThrow();
		return new Content(version.getVersionNumber(), version.getSpec());
	}
}
