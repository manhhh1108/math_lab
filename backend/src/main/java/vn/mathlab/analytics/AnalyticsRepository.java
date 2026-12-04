package vn.mathlab.analytics;

import java.util.List;
import java.util.UUID;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Repository;
import vn.mathlab.analytics.AnalyticsDtos.AnswerCount;
import vn.mathlab.analytics.AnalyticsDtos.Summary;

/**
 * Để PostgreSQL tự đếm và chỉ trả về kết quả. Nếu tải từng bài nộp lên rồi đếm bằng
 * Java, một lớp 45 em phải kéo về 45 bài làm chỉ để lấy vài con số.
 */
@Repository
class AnalyticsRepository {

	private final JdbcClient jdbc;

	AnalyticsRepository(JdbcClient jdbc) {
		this.jdbc = jdbc;
	}

	/** Một truy vấn cho mọi bài đã giao của lớp, không phải mỗi bài một truy vấn (N+1). */
	List<Summary> summarize(UUID classroomId) {
		return jdbc.sql("""
				SELECT a.id AS assignment_id,
					count(s.id) AS submitted,
					count(s.prediction_correct) AS predicted,
					count(*) FILTER (WHERE s.prediction_correct) AS predicted_right,
					count(*) FILTER (WHERE NOT s.prediction_correct
						AND s.grading_result @> '[{"step": "conclude", "correct": true}]') AS changed_mind
				FROM assignments a LEFT JOIN submissions s ON s.assignment_id = a.id
				WHERE a.classroom_id = :classroomId
				GROUP BY a.id""")
				.param("classroomId", classroomId).query(Summary.class).list();
	}

	/** Câu tự luận mỗi em một kiểu nên không đếm được. */
	List<AnswerCount> countAnswers(UUID assignmentId) {
		return jdbc.sql("""
				SELECT answer ->> 'step' AS step, answer ->> 'prompt' AS prompt,
					answer ->> 'answer' AS answer, (answer ->> 'correct')::boolean AS correct,
					count(*) AS students
				FROM submissions s CROSS JOIN LATERAL jsonb_array_elements(s.grading_result) answer
				WHERE s.assignment_id = :assignmentId
					AND s.payload #>> ARRAY[answer ->> 'step', 'value', 'type'] <> 'text'
				GROUP BY 1, 2, 3, 4
				ORDER BY students DESC, 3""")
				.param("assignmentId", assignmentId).query(AnswerCount.class).list();
	}

	List<UUID> findMissingStudentIds(UUID assignmentId) {
		return jdbc.sql("""
				SELECT e.student_id
				FROM assignments a JOIN enrollments e ON e.classroom_id = a.classroom_id
				WHERE a.id = :assignmentId AND NOT EXISTS (
					SELECT 1 FROM submissions s WHERE s.assignment_id = a.id AND s.student_id = e.student_id)""")
				.param("assignmentId", assignmentId).query(UUID.class).list();
	}
}
