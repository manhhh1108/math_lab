/**
 * Lưu bài đang làm dở của bài được giao vào bộ nhớ trình duyệt (`localStorage`).
 *
 * Trên điện thoại, màn hình tự khoá hay lỡ tay vuốt về là trang bị tải lại; nếu
 * không lưu, em mất hết và phải làm lại từ bước Dự đoán. Lưu ngay trên máy là đủ
 * cho tình huống đó và không tốn thêm lần gọi máy chủ nào. Đổi sang máy khác thì
 * không thấy bản lưu – đó là giới hạn có chủ đích.
 */

const PREFIX = 'mathlab:bai-dang-lam:'

/** Bản lưu cũ hơn 30 ngày thì bỏ: bài đó gần như chắc chắn đã hết hạn nộp. */
export const DRAFT_MAX_AGE_MS = 30 * 24 * 60 * 60 * 1000

interface StoredDraft {
  /** Dấu vân tay của đề lúc lưu; giáo viên sửa đề thì bản lưu không còn khớp. */
  fingerprint: string
  savedAt: number
  snapshot: unknown
}

/** Mỗi học sinh, mỗi bài một ô riêng, để nhiều em dùng chung một máy không lẫn bài. */
export function draftKey(userId: string, assignmentId: string): string {
  return `${PREFIX}${userId}:${assignmentId}`
}

/**
 * Dấu vân tay ngắn của nội dung đề (băm FNV-1a 32 bit trên chuỗi JSON).
 *
 * Không cần băm mật mã: chỉ để nhận ra "đề đã đổi", không phải để chống giả mạo.
 */
export function specFingerprint(spec: unknown): string {
  const text = JSON.stringify(spec)
  let hash = 0x811c9dc5
  for (let index = 0; index < text.length; index++) {
    hash ^= text.charCodeAt(index)
    hash = Math.imul(hash, 0x01000193)
  }
  return (hash >>> 0).toString(16)
}

export function saveDraft(
  key: string,
  fingerprint: string,
  snapshot: unknown,
  now = Date.now(),
): void {
  const draft: StoredDraft = { fingerprint, savedAt: now, snapshot }
  try {
    localStorage.setItem(key, JSON.stringify(draft))
  } catch {
    // Chế độ ẩn danh hoặc bộ nhớ đầy: không lưu được thì thôi, em vẫn làm bài bình thường.
  }
}

/**
 * @returns ảnh chụp đã lưu (chưa kiểm tra – `ExperimentRunner.restore` sẽ kiểm),
 *   hoặc `null` nếu không có, đề đã đổi, quá hạn hay dữ liệu hỏng. Ba trường hợp
 *   sau thì xoá luôn bản lưu.
 */
export function loadDraft(key: string, fingerprint: string, now = Date.now()): unknown {
  let text: string | null
  try {
    text = localStorage.getItem(key)
  } catch {
    return null
  }
  if (text === null) return null

  let draft: Partial<StoredDraft>
  try {
    draft = JSON.parse(text) as Partial<StoredDraft>
  } catch {
    clearDraft(key)
    return null
  }
  const fresh =
    typeof draft.savedAt === 'number' && now - draft.savedAt <= DRAFT_MAX_AGE_MS
  if (draft.fingerprint !== fingerprint || !fresh || draft.snapshot === undefined) {
    clearDraft(key)
    return null
  }
  return draft.snapshot
}

export function clearDraft(key: string): void {
  try {
    localStorage.removeItem(key)
  } catch {
    // Như trên: không truy cập được bộ nhớ thì cũng không có gì để xoá.
  }
}
