import { UNFOLD_PARAMETER, type ParameterValues, type Scene } from '../../contracts/index.ts'
import {
  Balance,
  pythagorasTriangles,
  squareOfSumPieces,
  type BalanceSide,
  type SideName,
} from '../../core/algebra/algebra.ts'
import type { Measurement } from '../../core/engine/EngineAdapter.ts'
import { formatNumber } from '../../core/format.ts'
import { button, drawing, html, STAGE_COLORS, svg, svgText } from '../stage/dom.ts'
import { StageAdapter } from '../stage/StageAdapter.ts'

export type AlgebraScene = Extract<Scene, { engine: 'algebra' }>

export interface AlgebraSnapshot {
  a: number
  b: number
  unfolded: number
  equation: string | null
}

const SIDES: [SideName, string][] = [
  ['left', 'Đĩa trái'],
  ['right', 'Đĩa phải'],
]

const BALANCE_ACTIONS = [
  ['− x', 'bớt một hộp x', 'x', -1],
  ['− 1', 'bớt một quả cân', 'ones', -1],
  ['+ 1', 'thêm một quả cân', 'ones', 1],
] as const

/** Đại số bằng hình: hằng đẳng thức, ghép hình Pythagore và cân thăng bằng. */
export class AlgebraAdapter extends StageAdapter<AlgebraScene, AlgebraSnapshot> {
  private a = 3
  private b = 2
  private unfolded = 0
  private balance = new Balance({ x: 1, ones: 0 }, { x: 0, ones: 0 })
  private readonly divideButton = button('Chia đều hai đĩa', () => {
    this.balance.divide()
    this.interacted()
  })

  update(patch: ParameterValues): void {
    const { a, b, [UNFOLD_PARAMETER]: unfold } = patch
    if (typeof a === 'number' && a > 0) this.a = a
    if (typeof b === 'number' && b > 0) this.b = b
    if (typeof unfold === 'number') this.unfolded = Math.min(1, Math.max(0, unfold / 100))
    this.refresh()
  }

  getState(): AlgebraSnapshot {
    const { a, b, unfolded } = this
    return { a, b, unfolded, equation: this.scene.model === 'balance' ? this.balance.text : null }
  }

  measure(): Measurement[] {
    const { a, b } = this
    const row = (label: string, amount: number) => ({ label, value: formatNumber(amount, 2) })
    switch (this.scene.model) {
      case 'squareOfSum':
        return [
          row('a²', a * a),
          row('b²', b * b),
          row('Hai mảnh ab', 2 * a * b),
          row('(a + b)²', (a + b) ** 2),
        ]
      case 'pythagoras':
        return [row('a²', a * a), row('b²', b * b), row('c²', a * a + b * b)]
      case 'balance':
        return [
          { label: 'Hai đĩa cân', value: this.balance.text },
          { label: 'Cân', value: this.balance.tilt === 0 ? 'Thăng bằng' : 'Lệch' },
        ]
    }
  }

  protected start(): void {
    this.unfolded = 0
    this.controls.replaceChildren()
    if (this.scene.model !== 'balance') return

    this.balance = new Balance(this.scene.left, this.scene.right)
    this.controls.append(
      ...SIDES.map(([side, name]) =>
        html(
          'div',
          'flex items-center gap-2 px-2',
          html('span', 'text-sm', name),
          ...BALANCE_ACTIONS.map(([label, action, kind, amount]) => {
            const element = button(label, () => {
              if (this.balance.change(side, kind, amount)) this.interacted()
            })
            element.setAttribute('aria-label', `${name}: ${action}`)
            return element
          }),
        ),
      ),
      this.divideButton,
    )
  }

  protected draw(): Node[] {
    switch (this.scene.model) {
      case 'squareOfSum':
        return [this.drawSquareOfSum()]
      case 'pythagoras':
        return [this.drawPythagoras()]
      case 'balance':
        return this.drawBalance()
    }
  }

  /* ----------------------------------------------------- Mô hình diện tích */

  private drawSquareOfSum(): Node {
    const { a, b } = this
    const at = (length: number) => (length * 210) / (a + b)
    const pieces = squareOfSumPieces(a, b, this.unfolded)
    const second = pieces[3]!.x + b / 2
    const side = (name: string, x: number, y: number) =>
      svgText(name, x, y, { 'font-size': 16, 'font-style': 'italic', fill: STAGE_COLORS.ink })
    return drawing(
      480,
      300,
      `Hình vuông cạnh a + b chia thành bốn mảnh, a = ${a}, b = ${b}`,
      svg(
        'g',
        { transform: 'translate(115 36)' },
        ...pieces.flatMap(({ name, x, y, width, height }) => [
          svg('rect', {
            x: at(x),
            y: at(y),
            width: at(width),
            height: at(height),
            fill: name === 'ab' ? STAGE_COLORS.warm : STAGE_COLORS.soft,
            stroke: STAGE_COLORS.ink,
            'stroke-width': 2,
          }),
          svgText(name, at(x + width / 2), at(y + height / 2) + 6, {
            'font-size': 17,
            fill: STAGE_COLORS.ink,
          }),
        ]),
        side('a', at(a / 2), -10),
        side('b', at(second), -10),
        side('a', -14, at(a / 2) + 5),
        side('b', -14, at(second) + 5),
      ),
    )
  }

  private drawPythagoras(): Node {
    const { a, b, unfolded } = this
    const at = (length: number) => (length * 250) / (a + b)
    // Tên phần còn trống chỉ hiện khi bốn tam giác đã nằm đúng chỗ.
    const names: [string, number, number][] =
      unfolded === 0
        ? [['c²', (a + b) / 2, (a + b) / 2]]
        : unfolded === 1
          ? [
              ['a²', a / 2, b + a / 2],
              ['b²', a + b / 2, b / 2],
            ]
          : []
    return drawing(
      480,
      300,
      `Bốn tam giác vuông có hai cạnh ${a} và ${b} nằm trong một hình vuông`,
      svg(
        'g',
        { transform: 'translate(115 25)' },
        svg('rect', {
          width: at(a + b),
          height: at(a + b),
          fill: STAGE_COLORS.warm,
          stroke: STAGE_COLORS.ink,
          'stroke-width': 2,
        }),
        ...names.map(([name, x, y]) =>
          svgText(name, at(x), at(y) + 7, { 'font-size': 20, fill: STAGE_COLORS.ink }),
        ),
        ...pythagorasTriangles(a, b, unfolded).map((corners) =>
          svg('polygon', {
            points: corners.map(({ x, y }) => `${at(x)},${at(y)}`).join(' '),
            fill: STAGE_COLORS.accent,
            'fill-opacity': 0.75,
            stroke: STAGE_COLORS.ink,
            'stroke-width': 1.5,
            'stroke-linejoin': 'round',
          }),
        ),
      ),
    )
  }

  /* --------------------------------------------------------- Cân thăng bằng */

  private drawBalance(): Node[] {
    const { left, right, tilt, text, isSolved, divisor } = this.balance
    this.divideButton.disabled = divisor === null
    // Trục y của SVG hướng xuống, nên bên nặng hơn có y lớn hơn.
    const drop = tilt * 14
    const equation = html(
      'p',
      'text-center text-2xl font-semibold',
      isSolved ? `${text} ✓` : text,
    )
    equation.setAttribute('role', 'status')
    return [
      equation,
      drawing(
        480,
        250,
        tilt === 0 ? 'Cân thăng bằng' : `Cân lệch, ${tilt > 0 ? 'đĩa trái' : 'đĩa phải'} nặng hơn`,
        svg('path', { d: 'M240 186L214 246H266Z', fill: STAGE_COLORS.quiet }),
        svg('line', {
          x1: 110,
          y1: 186 + drop,
          x2: 370,
          y2: 186 - drop,
          stroke: STAGE_COLORS.ink,
          'stroke-width': 6,
          'stroke-linecap': 'round',
        }),
        drawPan(left, 110, 156 + drop),
        drawPan(right, 370, 156 - drop),
      ),
    ]
  }
}

/** Hộp `x` xếp hàng dưới, quả cân xếp chồng lên trên, mỗi hàng 5 quả cho dễ đếm. */
function drawPan({ x, ones }: BalanceSide, center: number, y: number): Node {
  const box = 32
  const columns = 5
  const floor = y - (x > 0 ? box + 2 : 0)
  return svg(
    'g',
    {},
    svg('rect', { x: center - 95, y, width: 190, height: 7, rx: 3, fill: STAGE_COLORS.ink }),
    svg('rect', { x: center - 3, y, width: 6, height: 30, fill: STAGE_COLORS.ink }),
    ...Array.from({ length: x }, (_, i) => {
      const left = center + (i - x / 2) * (box + 3)
      return svg(
        'g',
        {},
        svg('rect', {
          x: left,
          y: y - box,
          width: box,
          height: box,
          rx: 4,
          fill: STAGE_COLORS.accent,
        }),
        svgText('x', left + box / 2, y - box / 2 + 6, { fill: '#fff', 'font-size': 18 }),
      )
    }),
    ...Array.from({ length: ones }, (_, i) => {
      const row = Math.floor(i / columns)
      const inRow = Math.min(columns, ones - row * columns)
      return svg('circle', {
        cx: center + ((i % columns) - (inRow - 1) / 2) * 24,
        cy: floor - 11 - row * 23,
        r: 10,
        fill: '#f2a600',
        stroke: STAGE_COLORS.ink,
      })
    }),
  )
}
