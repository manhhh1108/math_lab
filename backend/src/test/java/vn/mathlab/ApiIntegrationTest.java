package vn.mathlab;

import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.jwt;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;
import java.util.concurrent.Callable;
import java.util.concurrent.CyclicBarrier;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;
import org.junit.jupiter.api.BeforeEach;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.context.TestConfiguration;
import org.springframework.boot.testcontainers.service.connection.ServiceConnection;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.context.annotation.Bean;
import org.springframework.core.io.ClassPathResource;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;
import org.springframework.test.web.servlet.request.RequestPostProcessor;
import org.testcontainers.containers.GenericContainer;
import org.testcontainers.postgresql.PostgreSQLContainer;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;

/**
 * Nền cho test API chạy qua chuỗi bảo mật thật và PostgreSQL, Redis thật. Spring giữ lại
 * ngữ cảnh giữa các lớp con, nên cả bộ test chỉ khởi động một container.
 */
@SpringBootTest(properties = "mathlab.auth.teacher-code=ma-giao-vien-thu")
@AutoConfigureMockMvc
public abstract class ApiIntegrationTest {

	protected static final ObjectMapper MAPPER = new ObjectMapper();

	@TestConfiguration(proxyBeanMethods = false)
	static class Database {

		@Bean
		@ServiceConnection
		PostgreSQLContainer postgres() {
			return new PostgreSQLContainer("postgres:16-alpine");
		}

		@Bean
		@ServiceConnection(name = "redis")
		GenericContainer<?> redis() {
			return new GenericContainer<>("redis:7-alpine").withExposedPorts(6379);
		}
	}

	@Autowired
	protected MockMvc mockMvc;

	@Autowired
	protected JdbcTemplate jdbc;

	@BeforeEach
	void clearDatabase() {
		jdbc.execute("TRUNCATE users CASCADE");
	}

	protected RequestPostProcessor account(String role) {
		return account(role, "x");
	}

	protected RequestPostProcessor account(String role, String fullName) {
		UUID id = UUID.randomUUID();
		jdbc.update("INSERT INTO users (id, email, password_hash, full_name, role) VALUES (?, ?, 'x', ?, ?)",
				id, id + "@test.vn", fullName, role);
		return jwt().jwt(token -> token.subject(id.toString()))
				.authorities(new SimpleGrantedAuthority("ROLE_" + role));
	}

	protected static JsonNode example(String name) throws Exception {
		return MAPPER.readTree(new ClassPathResource("contracts/examples/" + name).getInputStream());
	}

	protected JsonNode send(MockHttpServletRequestBuilder request, RequestPostProcessor who, String json)
			throws Exception {
		if (json != null) {
			request.contentType(MediaType.APPLICATION_JSON).content(json);
		}
		String response = mockMvc.perform(request.with(who))
				.andExpect(status().is2xxSuccessful())
				.andReturn().getResponse().getContentAsString(StandardCharsets.UTF_8);
		return response.isEmpty() ? null : MAPPER.readTree(response);
	}

	/** Gọi cùng một yêu cầu nhiều lần đúng cùng lúc; trả về mã trạng thái đã sắp xếp. */
	protected static List<Integer> atTheSameTime(int times, Callable<Integer> request) throws Exception {
		CyclicBarrier start = new CyclicBarrier(times);
		try (ExecutorService pool = Executors.newFixedThreadPool(times)) {
			List<Future<Integer>> pending = new ArrayList<>();
			for (int i = 0; i < times; i++) {
				pending.add(pool.submit(() -> {
					start.await();
					return request.call();
				}));
			}
			List<Integer> statuses = new ArrayList<>();
			for (Future<Integer> each : pending) {
				statuses.add(each.get());
			}
			return statuses.stream().sorted().toList();
		}
	}
}
