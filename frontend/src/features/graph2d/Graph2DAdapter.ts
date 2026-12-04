import JXG from '../jsxgraph.ts'
import type { ParameterValues, Point2D, Scene } from '../../contracts/index.ts'
import type { AdapterAccess, EngineAdapter, Measurement } from '../../core/engine/EngineAdapter.ts'
import { formatNumber } from '../../core/format.ts'
import {
  compileExpression,
  findIntersections,
  type CompiledFunction,
} from './expression.ts'

/** Phần `scene` của một bài đồ thị hàm số. */
export type Graph2DScene = Extract<Scene, { engine: 'graph2d' }>

/** Ảnh chụp trạng thái dùng để chấm cổng và nộp bài. */
export interface Graph2DSnapshot {
  parameters: Record<string, number>
  /** Giao điểm hiện tại, chỉ có khi đề bật `showIntersections`. */
  intersections: Point2D[]
  /** Số vết đang hiển thị — bằng số lần học sinh đổi tham số (tối đa MAX_TRACES). */
  traceCount: number
}

/** Số vết tối đa giữ lại; nhiều hơn chỉ làm rối hình và nặng máy. */
const MAX_TRACES = 12

const DEFAULT_CURVE_COLOR = '#2563eb'
const TRACE_COLOR = '#94a3b8'

/**
 * Bộ mô phỏng đồ thị hàm số 2D (ADR-0002 §2.2, §2.3).
 *
 * <p>Phân vai rõ ràng: math.js lo phần **toán** (biên dịch biểu thức, tìm giao
 * điểm bằng thuật toán chia đôi tự viết trong {@link findIntersections}),
 * JSXGraph chỉ lo phần **vẽ**. Nhờ tách như vậy, toàn bộ phần toán kiểm thử
 * được mà không cần trình duyệt.
 */
export class Graph2DAdapter implements EngineAdapter<Graph2DScene, Graph2DSnapshot> {

  private board: JXG.Board | null = null
  private scene: Graph2DScene | null = null
  private parameters: Record<string, number> = {}

  private readonly compiled = new Map<string, CompiledFunction>()
  private readonly curves = new Map<string, JXG.Curve>()
  private traces: JXG.Curve[] = []
  private intersectionPoints: JXG.Point[] = []
  private intersections: Point2D[] = []
  private showResults = true

  mount(container: HTMLElement, scene: Graph2DScene): void {
    this.destroy()
    this.scene = scene

    const { viewport } = scene
    this.board = JXG.JSXGraph.initBoard(container, {
      // JSXGraph nhận khung nhìn theo thứ tự [trái, trên, phải, dưới].
      boundingbox: [viewport.xMin, viewport.yMax, viewport.xMax, viewport.yMin],
      axis: scene.showAxes,
      grid: scene.showGrid,
      showCopyright: false,
      showNavigation: false,
      // Cuộn chuột để phóng to sẽ cướp thao tác cuộn trang của học sinh trên
      // điện thoại; chỉ cho phóng to bằng hai ngón hoặc nút bấm riêng.
      zoom: { wheel: false, pinchHorizontal: false, pinchVertical: false },
      pan: { enabled: true, needTwoFingers: true },
      keepAspectRatio: false,
    })

    this.board.suspendUpdate()
    try {
      for (const fn of scene.functions) {
        this.compiled.set(fn.id, compileExpression(fn.expression))
      }
      this.createCurves(scene)
      this.createMarkedPoints(scene)
      this.refreshIntersections()
    } finally {
      this.board.unsuspendUpdate()
    }
  }

  update(patch: ParameterValues): void {
    const numericPatch = toNumeric(patch)
    if (Object.keys(numericPatch).length === 0) return

    // Chụp lại trạng thái *trước* khi đổi: vết phải là hình dạng cũ của đồ thị.
    const previous = { ...this.parameters }
    this.parameters = { ...this.parameters, ...numericPatch }

    if (!this.board) return

    this.board.suspendUpdate()
    try {
      this.leaveTrace(previous)
      // Các đường cong đọc `this.parameters` qua closure nên chỉ cần vẽ lại.
      this.board.update()
      this.refreshIntersections()
    } finally {
      this.board.unsuspendUpdate()
    }
  }

  getState(): Graph2DSnapshot {
    return {
      parameters: { ...this.parameters },
      intersections: this.intersections.map((point) => ({ ...point })),
      traceCount: this.traces.length,
    }
  }

  measure(): Measurement[] {
    return this.intersections.map(({ x, y }, index) => ({
      label: `Giao điểm ${index + 1}`,
      value: `(${formatNumber(x, 2)}; ${formatNumber(y, 2)})`,
    }))
  }

  reset(): void {
    this.parameters = {}
    if (!this.board) return

    this.board.suspendUpdate()
    try {
      this.clearTraces()
      this.refreshIntersections()
      this.board.update()
    } finally {
      this.board.unsuspendUpdate()
    }
  }

  /** Giao điểm thường chính là đáp án nên phải ẩn khi học sinh đang dự đoán. */
  setAccess({ showResults }: AdapterAccess): void {
    this.showResults = showResults
    for (const point of this.intersectionPoints) point.setAttribute({ visible: showResults })
  }

  /**
   * Trả lại bảng vẽ cho trình duyệt. Bỏ qua bước này là rò rỉ bộ nhớ và
   * listener mỗi lần học sinh chuyển bài (ADR-0002 §3).
   */
  destroy(): void {
    if (this.board) {
      JXG.JSXGraph.freeBoard(this.board)
    }
    this.board = null
    this.scene = null
    this.parameters = {}
    this.compiled.clear()
    this.curves.clear()
    this.traces = []
    this.intersectionPoints = []
    this.intersections = []
  }

  /* ------------------------------------------------------------- Nội bộ */

  private createCurves(scene: Graph2DScene): void {
    const board = this.requireBoard()
    for (const fn of scene.functions) {
      const compiled = this.compiled.get(fn.id)!
      const curve = board.create(
        'functiongraph',
        [
          (x: number) => compiled(x, this.parameters),
          scene.viewport.xMin,
          scene.viewport.xMax,
        ],
        {
          strokeColor: fn.color ?? DEFAULT_CURVE_COLOR,
          strokeWidth: 2.5,
          name: fn.label ?? '',
          withLabel: Boolean(fn.label),
          visible: fn.visible,
          highlight: false,
        },
      ) as JXG.Curve
      this.curves.set(fn.id, curve)
    }
  }

  private createMarkedPoints(scene: Graph2DScene): void {
    const board = this.requireBoard()
    for (const point of scene.markedPoints) {
      board.create('point', [point.x, point.y], {
        name: point.label ?? '',
        withLabel: Boolean(point.label),
        fixed: true,
        size: 3,
        strokeColor: '#dc2626',
        fillColor: '#dc2626',
      })
    }
  }

  /** Vẽ lại đồ thị với bộ tham số cũ, tô nhạt, để học sinh thấy quy luật biến thiên. */
  private leaveTrace(previousParameters: Record<string, number>): void {
    const scene = this.scene
    if (!scene || Object.keys(previousParameters).length === 0) return

    const board = this.requireBoard()
    for (const fn of scene.functions) {
      if (!fn.trace || !fn.visible) continue

      const compiled = this.compiled.get(fn.id)!
      const frozen = { ...previousParameters }
      const trace = board.create(
        'functiongraph',
        [(x: number) => compiled(x, frozen), scene.viewport.xMin, scene.viewport.xMax],
        {
          strokeColor: TRACE_COLOR,
          strokeWidth: 1,
          strokeOpacity: 0.55,
          withLabel: false,
          highlight: false,
          fixed: true,
        },
      ) as JXG.Curve
      this.traces.push(trace)
    }

    while (this.traces.length > MAX_TRACES) {
      const oldest = this.traces.shift()
      if (oldest) board.removeObject(oldest)
    }
  }

  private clearTraces(): void {
    const board = this.requireBoard()
    for (const trace of this.traces) {
      board.removeObject(trace)
    }
    this.traces = []
  }

  /**
   * Tính lại giao điểm bằng thuật toán chia đôi tự viết, rồi vẽ lại các điểm.
   *
   * <p>Cố ý không dùng phần tử `intersection` sẵn có của JSXGraph: tự tính thì
   * kết quả nằm trong {@link getState} để server chấm lại được, và học sinh có
   * thuật toán cụ thể để trình bày trước hội đồng.
   */
  private refreshIntersections(): void {
    const scene = this.scene
    const board = this.requireBoard()

    for (const point of this.intersectionPoints) {
      board.removeObject(point)
    }
    this.intersectionPoints = []
    this.intersections = []

    if (!scene?.showIntersections) return

    const visible = scene.functions.filter((fn) => fn.visible)
    if (visible.length < 2) return

    this.intersections = findIntersections(
      this.compiled.get(visible[0]!.id)!,
      this.compiled.get(visible[1]!.id)!,
      scene.viewport.xMin,
      scene.viewport.xMax,
      this.parameters,
    )

    for (const point of this.intersections) {
      this.intersectionPoints.push(
        board.create('point', [point.x, point.y], {
          name: '',
          fixed: true,
          visible: this.showResults,
          size: 4,
          strokeColor: '#16a34a',
          fillColor: '#16a34a',
        }) as JXG.Point,
      )
    }
  }

  private requireBoard(): JXG.Board {
    if (!this.board) {
      throw new Error('[Graph2DAdapter] Chưa gọi mount() nên chưa có bảng vẽ.')
    }
    return this.board
  }
}

/** Đồ thị hàm số chỉ quan tâm tham số kiểu số; bỏ qua công tắc và lựa chọn. */
function toNumeric(patch: ParameterValues): Record<string, number> {
  const result: Record<string, number> = {}
  for (const [key, value] of Object.entries(patch)) {
    if (typeof value === 'number' && Number.isFinite(value)) {
      result[key] = value
    }
  }
  return result
}
