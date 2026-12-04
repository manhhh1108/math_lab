import { formatNumber } from '../../core/format.ts'
import { drawing, STAGE_COLORS, svg, svgText } from './dom.ts'

export interface ChartItem {
  label: string
  value: number
  /** Chữ ghi trên cột; mặc định là giá trị. */
  text?: string
  /** Cột được chọn có màu đậm. Không cột nào được chọn thì mọi cột đều đậm. */
  selected?: boolean
}

interface AxisOptions {
  title: string
  /** Trục đứng bắt đầu từ đâu; khác 0 thì chênh lệch trông lớn hơn thật. */
  axisStart?: number
  axisEnd?: number
}

/** Đã kiểm tra phân biệt được với người mù màu; luôn đi kèm chú thích bằng chữ. */
const SLICE_COLORS = [
  '#257de0',
  '#f47230',
  '#00b894',
  '#f2a600',
  '#ee7fac',
  '#008a17',
  '#6a4ce2',
  '#ec4647',
]

export const PLOT = { left: 46, right: 12, top: 40, bottom: 28 }

/** Bước chia trục tròn trịa: 1, 2 hoặc 5 nhân với luỹ thừa của 10. */
export function niceStep(span: number, parts = 4): number {
  const rough = span / parts
  const power = 10 ** Math.floor(Math.log10(rough))
  return power * ([1, 2, 5].find((unit) => unit * power >= rough) ?? 10)
}

/** Trục đứng kèm lưới; trả về hàm đổi giá trị ra toạ độ y. */
export function verticalAxis(
  width: number,
  height: number,
  start: number,
  end: number,
  format: (value: number) => string = formatNumber,
): { nodes: Node[]; y: (value: number) => number } {
  const step = niceStep(end - start || 1)
  const top = Math.max(start + step, Math.ceil(end / step - 1e-9) * step)
  const y = (value: number) =>
    height - PLOT.bottom - ((value - start) / (top - start)) * (height - PLOT.top - PLOT.bottom)
  const ticks = [start]
  for (let tick = (Math.floor(start / step) + 1) * step; tick <= top + step / 1e3; tick += step) {
    ticks.push(tick)
  }
  const nodes = ticks.flatMap((tick) => [
    svg('line', {
      x1: PLOT.left,
      x2: width - PLOT.right,
      y1: y(tick),
      y2: y(tick),
      stroke: tick === start ? STAGE_COLORS.muted : STAGE_COLORS.rule,
    }),
    svgText(format(tick), PLOT.left - 6, y(tick) + 4, { 'text-anchor': 'end', 'font-size': 12 }),
  ])
  return { nodes, y }
}

export const chartTitle = (title: string) =>
  svgText(title, 8, 16, { 'text-anchor': 'start', fill: STAGE_COLORS.ink, 'font-weight': 600 })

export function barChart(
  items: readonly ChartItem[],
  {
    title,
    axisStart = 0,
    axisEnd = Math.max(0, ...items.map(({ value }) => value)),
    reference,
    touching = false,
    format,
    width = 480,
    height = 300,
    onSelect,
  }: AxisOptions & {
    /** Vạch ngang để đối chiếu, ví dụ xác suất lý thuyết. */
    reference?: { value: number; label: string }
    /** Cột sát nhau, dùng cho số liệu ghép nhóm. */
    touching?: boolean
    format?: (value: number) => string
    width?: number
    height?: number
    onSelect?: (index: number) => void
  },
): SVGSVGElement {
  const { nodes, y } = verticalAxis(width, height, axisStart, axisEnd, format)
  const band = (width - PLOT.left - PLOT.right) / items.length
  const thickness = touching ? band - 2 : Math.min(48, band * 0.6)
  const anySelected = items.some(({ selected }) => selected)

  const bars = items.map(({ label, value, text, selected }, index) => {
    const center = PLOT.left + band * (index + 0.5)
    const barHeight = Math.max(0, y(axisStart) - y(value))
    const top = y(axisStart) - barHeight
    const radius = Math.min(4, barHeight)
    const left = center - thickness / 2
    const group = svg(
      'g',
      {},
      svg('path', {
        d:
          `M${left} ${top + barHeight}v${radius - barHeight}q0 ${-radius} ${radius} ${-radius}` +
          `h${thickness - 2 * radius}q${radius} 0 ${radius} ${radius}v${barHeight - radius}z`,
        fill: anySelected && !selected ? STAGE_COLORS.quiet : STAGE_COLORS.accent,
      }),
      svgText(text ?? formatNumber(value), center, top - 5, {
        fill: STAGE_COLORS.ink,
        'font-size': 12,
        // Viền trắng che vạch đối chiếu chạy ngang sau con số.
        stroke: '#fff',
        'stroke-width': 4,
        'paint-order': 'stroke',
      }),
      svgText(label, center, height - 10, { 'font-size': 12 }),
    )
    if (onSelect) {
      // Vùng bấm phủ cả cột cho dễ chạm trên điện thoại.
      const hit = svg('rect', {
        x: center - band / 2,
        y: PLOT.top,
        width: band,
        height: height - PLOT.top,
        fill: 'transparent',
        class: 'cursor-pointer',
      })
      hit.addEventListener('click', () => onSelect(index))
      group.append(hit)
    }
    return group
  })

  const line = reference
    ? [
        referenceLine(width, y(reference.value)),
        svgText(reference.label, width - PLOT.right, 16, {
          'text-anchor': 'end',
          'font-size': 12,
          fill: STAGE_COLORS.reference,
        }),
      ]
    : []
  return drawing(width, height, title, chartTitle(title), ...nodes, ...line, ...bars)
}

export function referenceLine(width: number, y: number): SVGLineElement {
  return svg('line', {
    x1: PLOT.left,
    x2: width - PLOT.right,
    y1: y,
    y2: y,
    stroke: STAGE_COLORS.reference,
    'stroke-width': 2,
  })
}

export function polyline(points: string): SVGPolylineElement {
  return svg('polyline', {
    points,
    fill: 'none',
    stroke: STAGE_COLORS.accent,
    'stroke-width': 2,
    'stroke-linejoin': 'round',
  })
}

export function lineChart(
  items: readonly ChartItem[],
  { title, axisStart = 0, axisEnd = Math.max(0, ...items.map(({ value }) => value)) }: AxisOptions,
): SVGSVGElement {
  const [width, height] = [480, 300]
  const { nodes, y } = verticalAxis(width, height, axisStart, axisEnd)
  const band = (width - PLOT.left - PLOT.right) / items.length
  const x = (index: number) => PLOT.left + band * (index + 0.5)
  const top = (value: number) => y(Math.max(value, axisStart))
  return drawing(
    width,
    height,
    title,
    chartTitle(title),
    ...nodes,
    polyline(items.map(({ value }, i) => `${x(i)},${top(value)}`).join(' ')),
    ...items.flatMap(({ label, value }, i) => [
      svg('circle', {
        cx: x(i),
        cy: top(value),
        r: 5,
        fill: STAGE_COLORS.accent,
        stroke: '#fff',
        'stroke-width': 2,
      }),
      svgText(formatNumber(value), x(i), top(value) - 10, {
        fill: STAGE_COLORS.ink,
        'font-size': 12,
      }),
      svgText(label, x(i), height - 10, { 'font-size': 12 }),
    ]),
  )
}

export function pieChart(items: readonly ChartItem[], title: string): SVGSVGElement {
  const total = items.reduce((sum, { value }) => sum + value, 0)
  const most = SLICE_COLORS.length
  // Quá nhiều phần thì mắt không phân biệt nổi, nên gộp phần cuối lại.
  const slices =
    items.length <= most
      ? items
      : [
          ...items.slice(0, most - 1),
          {
            label: 'Còn lại',
            value: items.slice(most - 1).reduce((sum, { value }) => sum + value, 0),
          },
        ]
  const radius = 105
  const point = (portion: number) => {
    const angle = portion * 2 * Math.PI
    return `${150 + radius * Math.sin(angle)} ${160 - radius * Math.cos(angle)}`
  }
  let turned = 0
  return drawing(
    480,
    300,
    title,
    chartTitle(title),
    ...slices.flatMap(({ label, value }, i) => {
      const share = total === 0 ? 0 : value / total
      // Cung tròn đủ 360° có điểm đầu trùng điểm cuối nên SVG không vẽ; bớt một chút.
      const end = turned + Math.min(share, 0.99999)
      const large = share > 0.5 ? 1 : 0
      const path = `M150 160L${point(turned)}A${radius} ${radius} 0 ${large} 1 ${point(end)}Z`
      turned += share
      const y = 62 + i * 28
      return [
        svg('path', { d: path, fill: SLICE_COLORS[i]!, stroke: '#fff', 'stroke-width': 2 }),
        svg('rect', { x: 290, y: y - 11, width: 14, height: 14, rx: 3, fill: SLICE_COLORS[i]! }),
        svgText(`${label}: ${formatNumber(share * 100, 1)}%`, 312, y + 1, {
          'text-anchor': 'start',
          fill: STAGE_COLORS.ink,
        }),
      ]
    }),
  )
}
