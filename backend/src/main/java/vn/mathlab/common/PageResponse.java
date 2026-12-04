package vn.mathlab.common;

import java.util.List;
import java.util.function.Function;
import org.springframework.data.domain.Page;

/**
 * Một trang kết quả. Không trả thẳng {@link Page} của Spring Data ra ngoài vì
 * cấu trúc JSON của nó không được cam kết ổn định giữa các phiên bản.
 *
 * @param page số trang, đếm từ 0
 */
public record PageResponse<T>(List<T> items, int page, int size, long totalItems, int totalPages) {

	public static <E, T> PageResponse<T> of(Page<E> source, Function<E, T> mapper) {
		return new PageResponse<>(source.getContent().stream().map(mapper).toList(),
				source.getNumber(), source.getSize(), source.getTotalElements(), source.getTotalPages());
	}
}
