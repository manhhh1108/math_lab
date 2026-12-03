package vn.mathlab.common;

/**
 * Một lỗi gắn với một trường dữ liệu cụ thể.
 *
 * @param field   đường dẫn tới trường sai, ví dụ {@code steps.predict.question.options}
 * @param message mô tả bằng tiếng Việt để hiện ngay cạnh ô nhập trên giao diện
 */
public record FieldError(String field, String message) {
}
