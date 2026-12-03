/**
 * Thống kê kết quả học tập (GĐ5).
 *
 * <p>ADR-0003 §2.2: đây là module chỉ-đọc, được phép truy vấn Read-Model bằng
 * native SQL/JPQL chiếu thẳng sang DTO Projection thay vì gọi API Java của các
 * module khác — tránh N+1 khi tổng hợp báo cáo cho cả lớp.
 */
@org.springframework.modulith.ApplicationModule(
		displayName = "Phân tích kết quả",
		allowedDependencies = { "common" })
package vn.mathlab.analytics;
