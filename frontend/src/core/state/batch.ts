/**
 * Bộ gom thông báo (BatchNotifier) – ADR-0002 §2.1.
 *
 * Khi học sinh kéo một điểm ở 60fps, một thao tác có thể làm thay đổi hàng chục
 * `Property` liên quan. Nếu mỗi lần ghi đều bắn thông báo ngay thì lớp vẽ sẽ vẽ
 * lại nhiều lần thừa trong cùng một khung hình. `batch()` gom toàn bộ thay đổi
 * của một thao tác lại, chỉ thông báo **một lần cho mỗi Property** ở cuối.
 *
 * Module này cố tình không import `Property` để tránh phụ thuộc vòng: nó chỉ
 * làm việc với giao diện tối thiểu {@link Flushable}.
 */

export interface Flushable {
  /** Xả thông báo đang treo của đối tượng (gọi listener nếu giá trị đã đổi). */
  flushPendingNotification(): void
}

let depth = 0
let flushing = false

/** Hàng đợi giữ đúng thứ tự thêm vào (Set của JS bảo toàn insertion order). */
const pending = new Set<Flushable>()

/**
 * Đang trong một batch, hoặc đang xả hàng đợi của batch.
 *
 * Phải tính cả lúc đang xả: các `DerivedProperty` được tính lại trong lúc xả
 * cần tiếp tục xếp hàng thay vì thông báo ngay, nhờ vậy đồ thị hình thoi
 * (A → M, A → N, M ∧ N → MN) chỉ tính MN đúng một lần.
 */
export function isBatching(): boolean {
  return depth > 0 || flushing
}

/** Xếp một đối tượng vào hàng đợi xả cuối batch (trùng lặp sẽ bị bỏ qua). */
export function enqueueFlush(target: Flushable): void {
  pending.add(target)
}

/** Rút khỏi hàng đợi, dùng khi một Property bị huỷ giữa chừng. */
export function dequeueFlush(target: Flushable): void {
  pending.delete(target)
}

/**
 * Gom mọi thay đổi trong `fn` thành một đợt thông báo duy nhất.
 *
 * Batch lồng nhau chỉ xả ở lớp ngoài cùng. Nếu `fn` ném lỗi, hàng đợi vẫn được
 * xả để giao diện không kẹt ở trạng thái cũ, rồi lỗi mới được ném tiếp ra ngoài.
 */
export function batch<T>(fn: () => T): T {
  depth++
  try {
    return fn()
  } finally {
    depth--
    if (depth === 0) {
      flush()
    }
  }
}

function flush(): void {
  flushing = true
  try {
    // Vòng lặp (chứ không phải for...of) vì hàng đợi còn được bồi thêm trong
    // lúc xả: mỗi DerivedProperty tính lại xong lại đánh thức lớp phụ thuộc kế.
    while (pending.size > 0) {
      const next: Flushable = pending.values().next().value!
      pending.delete(next)
      next.flushPendingNotification()
    }
  } finally {
    flushing = false
  }
}
