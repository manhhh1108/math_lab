// Nhập từ `mathjs/number` chứ không phải `mathjs`: bản này chỉ mang số thực,
// bỏ ma trận, số phức, phân số và hệ đơn vị. Toán THCS không cần những thứ đó,
// mà gói tải về nhẹ đi khoảng ba lần — đúng mục tiêu chạy được trên máy phòng
// tin học cấu hình yếu (ADR-0002).
import { compile, type EvalFunction } from 'mathjs/number'

/**
 * Biên dịch biểu thức hàm số do người dùng nhập (ADR-0002 §2.2).
 *
 * <p>Tuyệt đối không dùng `eval()`: biểu thức là dữ liệu do giáo viên — và từ
 * GĐ6 là cả học sinh — nhập vào, nên phải coi như không đáng tin. `math.compile`
 * phân tích cú pháp thành cây biểu thức riêng của math.js, không bao giờ chạm
 * tới trình thông dịch JavaScript.
 *
 * Biểu thức cũng chỉ được biên dịch **một lần** rồi tái sử dụng: kéo thanh
 * trượt ở 60fps mà biên dịch lại mỗi khung hình thì máy phòng tin học không kham
 * nổi.
 */

/** Hàm một biến đã sẵn sàng vẽ: trả về NaN ở những chỗ không xác định. */
export type CompiledFunction = (
  x: number,
  parameters?: Readonly<Record<string, number>>,
) => number

export class ExpressionError extends Error {
  readonly expression: string

  constructor(expression: string, cause: unknown) {
    super(`Không hiểu biểu thức "${expression}".`)
    this.name = 'ExpressionError'
    this.expression = expression
    this.cause = cause
  }
}

/**
 * Các hàm/hằng math.js có thể bị lạm dụng hoặc vô nghĩa trong bài toán THCS.
 * Chặn ở đây là lớp phòng thủ thứ hai, sau ràng buộc ký tự của `ExpressionSchema`.
 */
const FORBIDDEN_IDENTIFIERS = new Set([
  'import',
  'createUnit',
  'evaluate',
  'parse',
  'simplify',
  'derivative',
  'help',
  'config',
])

/**
 * @param expression biểu thức theo cú pháp math.js, ví dụ `a*x + b`
 * @returns hàm tính giá trị tại một điểm x
 * @throws ExpressionError nếu biểu thức sai cú pháp hoặc dùng định danh bị cấm
 */
export function compileExpression(expression: string): CompiledFunction {
  for (const forbidden of FORBIDDEN_IDENTIFIERS) {
    // Bắt theo ranh giới từ để `importance` không bị nhầm thành `import`.
    if (new RegExp(`\\b${forbidden}\\b`).test(expression)) {
      throw new ExpressionError(expression, `Không cho phép dùng "${forbidden}".`)
    }
  }

  let code: EvalFunction
  try {
    code = compile(expression)
  } catch (error) {
    throw new ExpressionError(expression, error)
  }

  return (x, parameters = {}) => {
    try {
      const value: unknown = code.evaluate({ ...parameters, x })
      // Ngoài miền xác định (chia 0, căn số âm) math.js trả về giá trị không
      // phải số hữu hạn; đổi thành NaN để lớp vẽ tự ngắt nét đồ thị tại đó.
      return typeof value === 'number' && Number.isFinite(value) ? value : Number.NaN
    } catch {
      return Number.NaN
    }
  }
}

/**
 * Lấy mẫu một hàm trên đoạn [xMin, xMax] để tìm giao điểm và dựng vết.
 *
 * @param fn     hàm đã biên dịch
 * @param xMin   đầu trái của đoạn
 * @param xMax   đầu phải của đoạn
 * @param steps  số khoảng chia
 * @param parameters giá trị các tham số hiện tại
 * @returns mảng điểm, điểm ngoài miền xác định có y là NaN
 */
export function sampleFunction(
  fn: CompiledFunction,
  xMin: number,
  xMax: number,
  steps: number,
  parameters: Readonly<Record<string, number>> = {},
): { x: number; y: number }[] {
  if (steps < 1) {
    throw new Error('[graph2d] steps phải lớn hơn 0.')
  }
  const width = (xMax - xMin) / steps
  const points: { x: number; y: number }[] = []
  for (let i = 0; i <= steps; i++) {
    const x = xMin + i * width
    points.push({ x, y: fn(x, parameters) })
  }
  return points
}

/**
 * Tìm gần đúng giao điểm của hai hàm bằng phương pháp chia đôi.
 *
 * <p>Thuật toán: lấy mẫu hiệu `f - g` trên đoạn khảo sát; ở đâu hiệu đổi dấu thì
 * ở đó chắc chắn có nghiệm (định lý giá trị trung gian), rồi chia đôi liên tiếp
 * để thu hẹp. Đây là cách giải thích được cho học sinh lớp 9, khác với việc gọi
 * một bộ giải có sẵn.
 *
 * @param f, g hai hàm đã biên dịch
 * @param xMin, xMax đoạn khảo sát
 * @param parameters giá trị tham số hiện tại
 * @returns các giao điểm tìm được, sắp theo hoành độ tăng dần
 */
export function findIntersections(
  f: CompiledFunction,
  g: CompiledFunction,
  xMin: number,
  xMax: number,
  parameters: Readonly<Record<string, number>> = {},
  samples = 400,
): { x: number; y: number }[] {
  const difference: CompiledFunction = (x, params) => f(x, params) - g(x, params)
  const sampled = sampleFunction(difference, xMin, xMax, samples, parameters)

  // Hai đồ thị trùng khít nhau có vô số điểm chung, không phải một tập giao
  // điểm rời rạc. Trả về danh sách rỗng thay vì hàng trăm điểm vô nghĩa — ví dụ
  // khi học sinh kéo thanh trượt làm hai đường thẳng chồng lên nhau.
  const finite = sampled.filter((point) => !Number.isNaN(point.y))
  const zeros = finite.filter((point) => point.y === 0).length
  if (finite.length > 0 && zeros * 2 > finite.length) {
    return []
  }

  const roots: { x: number; y: number }[] = []
  for (let i = 1; i < sampled.length; i++) {
    const left = sampled[i - 1]!
    const right = sampled[i]!
    if (Number.isNaN(left.y) || Number.isNaN(right.y)) continue

    if (left.y === 0) {
      roots.push({ x: left.x, y: f(left.x, parameters) })
      continue
    }
    if (left.y * right.y < 0) {
      const x = bisect(difference, left.x, right.x, parameters)
      roots.push({ x, y: f(x, parameters) })
    }
  }

  // Gộp các nghiệm nằm sát nhau hơn một bước lấy mẫu: chúng chỉ là cùng một
  // giao điểm bị bắt hai lần. Hệ số 1,5 để sai số dấu phẩy động không lọt lưới.
  return dedupeByX(roots, ((xMax - xMin) / samples) * 1.5)
}

function bisect(
  fn: CompiledFunction,
  left: number,
  right: number,
  parameters: Readonly<Record<string, number>>,
  iterations = 60,
): number {
  let lo = left
  let hi = right
  let loValue = fn(lo, parameters)

  for (let i = 0; i < iterations; i++) {
    const mid = (lo + hi) / 2
    const midValue = fn(mid, parameters)
    if (midValue === 0) return mid
    if (loValue * midValue < 0) {
      hi = mid
    } else {
      lo = mid
      loValue = midValue
    }
  }
  return (lo + hi) / 2
}

function dedupeByX(
  points: { x: number; y: number }[],
  tolerance: number,
): { x: number; y: number }[] {
  const sorted = [...points].sort((a, b) => a.x - b.x)
  const result: { x: number; y: number }[] = []
  for (const point of sorted) {
    const previous = result.at(-1)
    if (!previous || Math.abs(point.x - previous.x) > tolerance) {
      result.push(point)
    }
  }
  return result
}
