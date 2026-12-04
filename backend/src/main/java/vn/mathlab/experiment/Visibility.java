package vn.mathlab.experiment;

/**
 * Ai mở được bài. Không cần mức "chỉ lớp của tôi": giao bài riêng tư cho lớp thì
 * đúng lớp đó mở được, và chỉ qua bài đã giao.
 */
enum Visibility {

	/** Chỉ chủ bài. */
	PRIVATE,
	/** Người đăng nhập có đường dẫn thì mở được, nhưng không hiện trong thư viện. */
	UNLISTED,
	/** Hiện trong thư viện chung. */
	PUBLIC
}
