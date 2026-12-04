/**
 * Bộ đọc & chấm đáp án dạng số theo thói quen viết của học sinh Việt Nam
 * (ADR-0002 §2.4).
 *
 * Học sinh lớp 6–9 gõ đáp án rất đa dạng: `3,5` (SGK Việt Nam), `3.5` (máy
 * tính bỏ túi), `7/2` (phân số chưa rút gọn), `1.000` (một nghìn). Nếu chỉ gọi
 * `Number()` thì `3,5` thành `NaN` còn `1.000` thành `1` – học sinh làm đúng
 * mà bị chấm sai.
 */

/** Các dấu trừ hay gặp khi chép từ sách in hoặc bàn phím khác nhau. */
const MINUS_SIGNS = /[−‒–—]/g

/** Thân số chỉ được chứa chữ số và hai loại dấu phân cách. */
const NUMERIC_BODY = /^[\d.,]+$/

/** Dạng đã chuẩn hoá về dấu chấm thập phân kiểu máy. */
const CANONICAL = /^(?:\d+(?:\.\d+)?|\.\d+)$/

/** Nhóm hàng nghìn kiểu Việt Nam: 1.000 / 12.345.678 (không bắt đầu bằng 0). */
const THOUSAND_GROUPS = /^[1-9]\d{0,2}(?:\.\d{3})+$/

/**
 * Đọc một đáp án số do học sinh gõ, trả về `null` nếu không hiểu được.
 *
 * Quy tắc phân biệt dấu thập phân và dấu phân nhóm hàng nghìn:
 * - Có **cả** `.` và `,`: dấu đứng **sau** là dấu thập phân (`1.234,5` và
 *   `1,234.5` đều cho 1234,5).
 * - Chỉ có `,`: luôn là dấu thập phân (`3,5` → 3,5); nhiều hơn một dấu phẩy là
 *   không hợp lệ.
 * - Chỉ có `.`: là phân nhóm hàng nghìn nếu khớp đúng mẫu `1.000` / `12.345.678`,
 *   còn lại là dấu thập phân (`3.5` → 3,5; `0.125` → 0,125).
 */
export function parseNumericAnswer(raw: string): number | null {
  const normalized = raw.replace(MINUS_SIGNS, '-').replace(/\s/g, '')
  if (normalized.length === 0) return null

  const parts = normalized.split('/')
  if (parts.length === 1) {
    return parseSignedDecimal(parts[0]!)
  }
  if (parts.length !== 2) return null

  const numerator = parseSignedDecimal(parts[0]!)
  const denominator = parseSignedDecimal(parts[1]!)
  if (numerator === null || denominator === null || denominator === 0) {
    return null
  }
  return numerator / denominator
}

/**
 * Chấm một đáp án số với sai số cho phép.
 *
 * `tolerance` mặc định rất nhỏ nhưng khác 0, vừa đủ để bỏ qua sai số dấu phẩy
 * động của IEEE-754 (ví dụ `0.1 + 0.2 !== 0.3`) mà không nới lỏng đáp án.
 */
export function isNumericAnswerCorrect(
  raw: string,
  expected: number,
  tolerance = 1e-9,
): boolean {
  if (!(tolerance >= 0)) {
    throw new Error('[grading] tolerance phải là số không âm.')
  }
  const parsed = parseNumericAnswer(raw)
  if (parsed === null) return false
  // 3.6 - 3.5 trên máy tính lớn hơn 0.1 một chút; không để học sinh mất điểm vì thế.
  return Math.abs(parsed - expected) <= tolerance + 1e-9
}

function parseSignedDecimal(token: string): number | null {
  const sign = token.startsWith('-') ? -1 : 1
  const body =
    token.startsWith('-') || token.startsWith('+') ? token.slice(1) : token

  if (!NUMERIC_BODY.test(body)) return null

  const canonical = toCanonical(body)
  if (canonical === null || !CANONICAL.test(canonical)) return null

  return sign * Number(canonical)
}

function toCanonical(body: string): string | null {
  const lastDot = body.lastIndexOf('.')
  const lastComma = body.lastIndexOf(',')

  if (lastDot >= 0 && lastComma >= 0) {
    const [decimalSeparator, groupSeparator] =
      lastComma > lastDot ? [',', '.'] : ['.', ',']
    return replaceAll(body, groupSeparator, '').replace(decimalSeparator, '.')
  }

  if (lastComma >= 0) {
    // Dấu phẩy ở Việt Nam luôn là dấu thập phân nên chỉ được xuất hiện một lần.
    if (body.indexOf(',') !== lastComma) return null
    return body.replace(',', '.')
  }

  if (lastDot >= 0 && THOUSAND_GROUPS.test(body)) {
    return replaceAll(body, '.', '')
  }

  // Còn lại: không dấu, hoặc đúng một dấu chấm đóng vai trò dấu thập phân.
  return body.indexOf('.') === lastDot ? body : null
}

function replaceAll(input: string, search: string, replacement: string): string
{
  return input.split(search).join(replacement)
}
