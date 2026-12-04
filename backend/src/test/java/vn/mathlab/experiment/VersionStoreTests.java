package vn.mathlab.experiment;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

import java.util.Optional;
import java.util.UUID;
import org.junit.jupiter.api.Test;
import org.springframework.data.redis.RedisConnectionFailureException;
import org.springframework.data.redis.core.StringRedisTemplate;
import tools.jackson.databind.json.JsonMapper;

class VersionStoreTests {

	@Test
	void redisHongThiVanDocDuocBai() {
		ExperimentVersionRepository versions = mock();
		StringRedisTemplate redis = mock();
		when(redis.opsForValue()).thenThrow(new RedisConnectionFailureException("mất kết nối"));
		when(versions.findById(any())).thenReturn(Optional.of(new ExperimentVersion(UUID.randomUUID(), 3,
				new JsonMapper().createObjectNode().put("title", "Bài"), null, UUID.randomUUID())));

		VersionStore.Content found = new VersionStore(versions, redis).get(UUID.randomUUID());

		assertThat(found.number()).isEqualTo(3);
		assertThat(found.spec().path("title").asString()).isEqualTo("Bài");
	}
}
