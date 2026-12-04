import type { ConstructionStep, Point2D, Scene } from '../../contracts/index.ts'
import type { AdapterAccess, EngineAdapter, Measurement } from '../../core/engine/EngineAdapter.ts'
import { formatNumber } from '../../core/format.ts'
import {
  GeometryModel,
  type GeometryValue,
  type MeasureUnit,
} from '../../core/geometry/construction.ts'
import { labelDirection } from '../../core/geometry/label.ts'
import JXG from '../jsxgraph.ts'

export type Geometry2DScene = Extract<Scene, { engine: 'geometry2d' }>

export interface Geometry2DSnapshot {
  points: Record<string, Point2D>
  measures: Record<string, number>
}

const COLORS = { free: '#5b3fc4', derived: '#64748b', shape: '#2b2350', measure: '#b4381f' }

/** Khoảng cách từ điểm tới tên của nó, tính bằng pixel. */
const LABEL_GAP = 20

const UNIT_SUFFIX: Record<MeasureUnit, string> = { length: '', angle: '°', area: '', ratio: '' }

/** Tỉ số thường nhỏ hơn 1 nên cần hai chữ số thập phân mới thấy được nó đứng yên. */
function measureText({ amount, unit }: { amount: number; unit: MeasureUnit }): string {
  return formatNumber(amount, unit === 'ratio' ? 2 : 1) + UNIT_SUFFIX[unit]
}

/** Bản khai báo kiểu của JSXGraph thiếu hàm đọc thuộc tính hiển thị này. */
type VisibleElement = JXG.GeometryElement & { evalVisProp(key: string): unknown }

/**
 * Bộ mô phỏng hình học phẳng động (ADR-0002 §2.2).
 *
 * {@link GeometryModel} tính mọi toạ độ và ràng buộc; JSXGraph chỉ vẽ lại con số
 * có sẵn và báo học sinh vừa kéo điểm nào tới đâu.
 */
export class Geometry2DAdapter
  implements EngineAdapter<Geometry2DScene, Geometry2DSnapshot>
{
  private board: JXG.Board | null = null
  private model: GeometryModel | null = null
  private steps: readonly ConstructionStep[] = []
  private readonly draggable = new Map<string, JXG.Point>()
  private measures: JXG.Text[] = []
  /** Những nét vẽ nhìn thấy được của từng bước dựng, để phát lại cách dựng. */
  private readonly parts = new Map<string, JXG.GeometryElement[]>()
  private shownSteps: number | null = null
  private showResults = true
  private notify: () => void = () => {}

  mount(container: HTMLElement, scene: Geometry2DScene): void {
    this.destroy()
    const { viewport } = scene
    this.steps = scene.construction
    this.model = new GeometryModel(scene.construction, scene)
    this.board = JXG.JSXGraph.initBoard(container, {
      boundingbox: [viewport.xMin, viewport.yMax, viewport.xMax, viewport.yMin],
      axis: false,
      grid: false,
      showCopyright: false,
      showNavigation: false,
      zoom: { wheel: false, pinchHorizontal: false, pinchVertical: false },
      pan: { enabled: true, needTwoFingers: true },
      // Bắt buộc: nếu hai trục khác tỉ lệ thì đường tròn méo và góc vuông bị lệch.
      keepAspectRatio: true,
    })

    this.board.suspendUpdate()
    try {
      // Lưới tự động của JSXGraph quá dày; một ô phải đúng bằng một đơn vị.
      if (scene.showGrid) this.board.create('grid', [], { majorStep: 1, minorElements: 0 })
      for (const step of scene.construction) {
        const before = this.board.objectsList.length
        this.draw(step)
        // JSXGraph tự tạo thêm điểm phụ đã ẩn sẵn (đầu mút của đường, đỉnh đa giác);
        // chỉ giữ những nét đang hiện, kẻo lúc phát lại chúng lộ ra.
        this.parts.set(
          step.id,
          (this.board.objectsList.slice(before) as VisibleElement[]).filter((element) =>
            element.evalVisProp('visible'),
          ),
        )
      }
    } finally {
      this.board.unsuspendUpdate()
    }
  }

  /** Hình học phẳng thao tác thẳng trên hình nên không có thanh trượt nào. */
  update(): void {}

  getState(): Geometry2DSnapshot {
    const snapshot: Geometry2DSnapshot = { points: {}, measures: {} }
    for (const { id } of this.steps) {
      const value = this.model?.value(id)
      if (value?.kind === 'point') snapshot.points[id] = { x: value.x, y: value.y }
      if (value?.kind === 'measure') snapshot.measures[id] = value.amount
    }
    return snapshot
  }

  measure(): Measurement[] {
    return this.steps.flatMap((step) => {
      const value = this.read(step.id, 'measure')
      return value
        ? [
            {
              label: measureName(step),
              value: measureText(value),
            },
          ]
        : []
    })
  }

  reset(): void {
    this.model?.reset()
    this.refresh()
  }

  destroy(): void {
    if (this.board) JXG.JSXGraph.freeBoard(this.board)
    this.board = null
    this.model = null
    this.steps = []
    this.draggable.clear()
    this.measures = []
    this.parts.clear()
    this.shownSteps = null
    this.showResults = true
    this.notify = () => {}
  }

  setAccess({ canInteract, showResults }: AdapterAccess): void {
    for (const point of this.draggable.values()) point.setAttribute({ fixed: !canInteract })
    this.showResults = showResults
    this.applyVisibility()
  }

  showSteps(count: number | null): void {
    this.shownSteps = count
    this.applyVisibility()
  }

  /** Một nét hiện ra khi bước của nó đã tới lượt, và nếu là số đo thì phải được phép xem. */
  private applyVisibility(): void {
    const measures = new Set<JXG.GeometryElement>(this.measures)
    this.board?.suspendUpdate()
    this.steps.forEach(({ id }, index) => {
      const reached = this.shownSteps === null || index < this.shownSteps
      for (const element of this.parts.get(id) ?? []) {
        element.setAttribute({ visible: reached && (this.showResults || !measures.has(element)) })
      }
    })
    this.board?.unsuspendUpdate()
  }

  onInteraction(listener: () => void): void {
    this.notify = listener
  }

  /* ------------------------------------------------------------- Vẽ hình */

  private draw(step: ConstructionStep): void {
    const { id, type } = step
    const board = this.board!

    switch (type) {
      case 'point':
      case 'pointOn':
      case 'midpoint':
      case 'intersection':
        this.drawPoint(step)
        break

      case 'segment':
      case 'line':
      case 'perpendicular':
      case 'parallel':
      case 'angleBisector': {
        const end = (t: number) =>
          this.coords(id, 'line', ({ p, d }) => ({ x: p.x + t * d.x, y: p.y + t * d.y }))
        board.create('line', [end(0), end(1)], {
          ...SHAPE_STYLE,
          straightFirst: type !== 'segment',
          straightLast: type !== 'segment',
        })
        break
      }

      case 'circle':
        board.create(
          'circle',
          [
            this.coords(id, 'circle', ({ center }) => center),
            () => this.read(id, 'circle')?.radius ?? NaN,
          ],
          SHAPE_STYLE,
        )
        break

      case 'polygon':
        board.create(
          'polygon',
          step.inputs.map((input) => this.coords(input, 'point', (point) => point)),
          {
            ...SHAPE_STYLE,
            fillColor: COLORS.free,
            fillOpacity: 0.08,
            vertices: { visible: false, fixed: true },
            borders: SHAPE_STYLE,
          },
        )
        break

      case 'distance':
      case 'angle':
      case 'area':
      case 'sum':
      case 'ratio': {
        // Nhãn độ dài nằm trên cạnh nên nâng lên 6px để nét vẽ không gạch ngang chữ.
        const lift = type === 'distance' ? 6 / board.unitY : 0
        const text = board.create(
          'text',
          [
            ...this.coords(id, 'measure', ({ at }) => ({ x: at.x, y: at.y + lift })),
            () => this.describe(step),
          ],
          {
            fixed: true,
            highlight: false,
            color: COLORS.measure,
            fontSize: 14,
            anchorX: type === 'sum' || type === 'ratio' ? 'left' : 'middle',
            anchorY: type === 'distance' ? 'bottom' : 'middle',
          },
        ) as JXG.Text
        this.measures.push(text)
        break
      }
    }
  }

  private drawPoint(step: ConstructionStep): void {
    const { id } = step
    const canDrag = this.model!.isDraggable(id)
    const color = canDrag ? COLORS.free : COLORS.derived
    const value = this.read(id, 'point')
    const point = this.board!.create(
      'point',
      canDrag ? [value?.x ?? NaN, value?.y ?? NaN] : this.coords(id, 'point', (each) => each),
      {
        id,
        withLabel: false,
        fixed: !canDrag,
        // Điểm kéo được to hơn hẳn để ngón tay chạm trúng trên điện thoại.
        size: canDrag ? 6 : 3,
        strokeColor: color,
        fillColor: color,
        showInfobox: false,
      },
    ) as JXG.Point
    this.drawPointName(step)
    if (!canDrag) return

    this.draggable.set(id, point)
    let moved = false
    point.on('drag', () => {
      moved = true
      this.model?.drag(id, { x: point.X(), y: point.Y() })
      this.refresh()
    })
    // Báo khi nhấc tay chứ không báo từng điểm ảnh, để "thao tác 5 lần" đúng
    // nghĩa là 5 lần kéo.
    point.on('up', () => {
      if (moved) this.notify()
      moved = false
    })
    point.on('keydrag', () => this.notify())
  }

  private drawPointName({ id, label }: ConstructionStep): void {
    const board = this.board!
    const neighbours = connectedPoints(id, this.steps)
    const axis = (name: 'x' | 'y', unit: 'unitX' | 'unitY') => () => {
      const value = this.read(id, 'point')
      if (!value) return NaN
      const others = neighbours.flatMap((other) => this.read(other, 'point') ?? [])
      return value[name] + (labelDirection(value, others)[name] * LABEL_GAP) / board[unit]
    }
    board.create('text', [axis('x', 'unitX'), axis('y', 'unitY'), label ?? id], {
      fixed: true,
      highlight: false,
      color: COLORS.shape,
      fontSize: 16,
      anchorX: 'middle',
      anchorY: 'middle',
    })
  }

  /** Đưa các điểm kéo được về vị trí hợp lệ của mô hình rồi vẽ lại một lần. */
  private refresh(): void {
    for (const [id, point] of this.draggable) {
      const value = this.read(id, 'point')
      point.setPositionDirectly(JXG.COORDS_BY_USER, [value?.x ?? NaN, value?.y ?? NaN])
    }
    this.board?.update()
  }

  private describe(step: ConstructionStep): string {
    const value = this.read(step.id, 'measure')
    if (!value) return ''
    const amount = measureText(value)
    return step.label ? `${step.label} = ${amount}` : amount
  }

  private read<K extends GeometryValue['kind']>(id: string, kind: K) {
    const value = this.model?.value(id)
    return value?.kind === kind ? (value as Extract<GeometryValue, { kind: K }>) : null
  }

  /** Cặp hàm toạ độ cho JSXGraph; `NaN` khiến nó tự ẩn đối tượng không xác định. */
  private coords<K extends GeometryValue['kind']>(
    id: string,
    kind: K,
    pick: (value: Extract<GeometryValue, { kind: K }>) => Point2D,
  ): [() => number, () => number] {
    const axis = (name: 'x' | 'y') => () => {
      const value = this.read(id, kind)
      return value ? pick(value)[name] : NaN
    }
    return [axis('x'), axis('y')]
  }
}

/** Tên cột trong nhật ký: `MN`, `Góc A`, hoặc nhãn do đề đặt. */
function measureName({ id, type, label, inputs }: ConstructionStep): string {
  if (label) return label
  if (type === 'distance') return inputs.join('')
  if (type === 'angle') return `Góc ${inputs[1]}`
  return type === 'area' ? 'Diện tích' : id
}

/** Các điểm được nối với `id` bằng một nét vẽ. */
function connectedPoints(id: string, steps: readonly ConstructionStep[]): string[] {
  return steps.flatMap((step) => {
    if (step.type === 'midpoint' && step.id === id) return step.inputs
    const index = step.inputs.indexOf(id)
    if (index < 0) return []
    if (step.type === 'segment' || step.type === 'line') return [step.inputs[1 - index]!]
    if (step.type === 'polygon') {
      const { length } = step.inputs
      return [step.inputs[(index + 1) % length]!, step.inputs[(index + length - 1) % length]!]
    }
    return []
  })
}

const SHAPE_STYLE = {
  strokeColor: COLORS.shape,
  strokeWidth: 2,
  fixed: true,
  highlight: false,
  withLabel: false,
}
