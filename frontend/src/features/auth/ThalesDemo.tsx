import { useState, type KeyboardEvent, type PointerEvent } from 'react'
import { angleAt } from '../../core/geometry/measure.ts'

const A = { x: -5, y: 0 }
const B = { x: 5, y: 0 }
const RADIUS = 5
/** Không cho M trùng A hoặc B, vì khi đó không còn góc để đo. */
const LIMIT = 8

/** Thí nghiệm nhỏ ở trang đăng nhập: điểm M trên nửa đường tròn đường kính AB. */
export function ThalesDemo() {
  const [degrees, setDegrees] = useState(62)
  const t = (degrees * Math.PI) / 180
  const m = { x: RADIUS * Math.cos(t), y: RADIUS * Math.sin(t) }
  const angle = Math.round(angleAt(A, m, B) ?? 0)

  const moveTo = (value: number) =>
    setDegrees(Math.min(180 - LIMIT, Math.max(LIMIT, value)))

  function drag(event: PointerEvent<SVGSVGElement>) {
    if (event.type === 'pointermove' && event.buttons === 0) return
    const svg = event.currentTarget
    const matrix = svg.getScreenCTM()
    if (!matrix) return
    const at = new DOMPoint(event.clientX, event.clientY).matrixTransform(matrix.inverse())
    // Trục y của SVG hướng xuống nên phải đổi dấu. Điểm chạm dưới AB được kéo về nửa trên.
    moveTo((Math.atan2(Math.max(0, -at.y), at.x) * 180) / Math.PI)
  }

  function press(event: KeyboardEvent) {
    const step = { ArrowLeft: 3, ArrowUp: 3, ArrowRight: -3, ArrowDown: -3 }[event.key]
    if (!step) return
    event.preventDefault()
    moveTo(degrees + step)
  }

  // Dấu góc vuông: hai cạnh đơn vị dọc theo MA và MB.
  const toward = (end: { x: number }) => {
    const d = { x: end.x - m.x, y: -m.y }
    const length = Math.hypot(d.x, d.y)
    return { x: (d.x / length) * 0.55, y: (d.y / length) * 0.55 }
  }
  const u = toward(A)
  const v = toward(B)

  return (
    <section>
      <h1 className="text-4xl font-bold md:text-5xl">Kéo điểm M thử xem</h1>
      <p className="mt-3 max-w-[45ch] text-lg text-muted">
        M chạy trên nửa đường tròn. Góc tại M có đổi không?
      </p>
      <svg
        viewBox="-6.4 -6.4 12.8 7.6"
        onPointerDown={(event) => {
          event.currentTarget.setPointerCapture(event.pointerId)
          drag(event)
        }}
        onPointerMove={drag}
        className="mt-4 w-full max-w-2xl cursor-grab touch-none select-none active:cursor-grabbing"
      >
        <path
          d="M -5 0 A 5 5 0 0 1 5 0"
          className="fill-none stroke-muted"
          strokeWidth="0.06"
          strokeDasharray="0.2 0.16"
        />
        <path
          d={`M -5 0 L ${m.x} ${-m.y} L 5 0 Z`}
          className="fill-accent/10 stroke-accent"
          strokeWidth="0.1"
          strokeLinejoin="round"
        />
        <path
          d={`M ${m.x + u.x} ${-(m.y + u.y)} l ${v.x} ${-v.y} L ${m.x + v.x} ${-(m.y + v.y)}`}
          className="fill-none stroke-margin"
          strokeWidth="0.08"
        />
        <g className="fill-ink font-display font-semibold" fontSize="0.65" textAnchor="middle">
          <text x="-5.6" y="0.5">A</text>
          <text x="5.6" y="0.5">B</text>
          <text x={m.x * 1.14} y={-m.y * 1.14 + 0.2}>M</text>
        </g>
        <text
          y="-1"
          textAnchor="middle"
          fontSize="1.1"
          className="fill-margin font-display font-bold"
        >
          {angle}°
        </text>
        <circle
          cx={m.x}
          cy={-m.y}
          r="0.34"
          tabIndex={0}
          role="slider"
          aria-label="Vị trí điểm M"
          aria-valuemin={LIMIT}
          aria-valuemax={180 - LIMIT}
          aria-valuenow={Math.round(degrees)}
          aria-valuetext={`Góc tại M bằng ${angle} độ`}
          onKeyDown={press}
          className="fill-accent stroke-sheet"
          strokeWidth="0.1"
        />
      </svg>
    </section>
  )
}
