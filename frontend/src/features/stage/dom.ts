type Attributes = Record<string, string | number>

/** Khung mô phỏng luôn nền trắng, kể cả ở chế độ tối, nên màu ở đây cố định. */
export const STAGE_COLORS = {
  ink: '#2b2350',
  muted: '#5c567f',
  rule: '#dde2f4',
  accent: '#5b3fc4',
  quiet: '#b9b3dc',
  warm: '#ffe9b8',
  soft: '#e6e0f7',
  reference: '#b4381f',
}

export function html<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  className = '',
  ...children: (Node | string)[]
): HTMLElementTagNameMap[K] {
  const element = document.createElement(tag)
  element.className = className
  element.append(...children)
  return element
}

export function svg<K extends keyof SVGElementTagNameMap>(
  tag: K,
  attributes: Attributes = {},
  ...children: (Node | string)[]
): SVGElementTagNameMap[K] {
  const element = document.createElementNS('http://www.w3.org/2000/svg', tag)
  for (const [name, value] of Object.entries(attributes)) element.setAttribute(name, String(value))
  element.append(...children)
  return element
}

/** Một hình SVG co giãn theo khung; `label` đọc cho người không nhìn thấy hình. */
export function drawing(
  width: number,
  height: number,
  label: string,
  ...children: Node[]
): SVGSVGElement {
  return svg(
    'svg',
    { viewBox: `0 0 ${width} ${height}`, role: 'img', 'aria-label': label, class: 'block w-full' },
    ...children,
  )
}

export function svgText(
  content: string,
  x: number,
  y: number,
  attributes: Attributes = {},
): SVGTextElement {
  return svg(
    'text',
    { x, y, 'font-size': 13, 'text-anchor': 'middle', fill: STAGE_COLORS.muted, ...attributes },
    content,
  )
}

export function button(label: string, onClick: () => void): HTMLButtonElement {
  const element = html(
    'button',
    'min-h-11 rounded-lg border border-[#cbd4f2] bg-white px-3 py-2 text-sm font-medium text-[#2b2350] enabled:hover:border-[#5b3fc4] disabled:opacity-40 aria-pressed:border-[#5b3fc4] aria-pressed:bg-[#5b3fc4] aria-pressed:text-white',
    label,
  )
  element.type = 'button'
  element.addEventListener('click', onClick)
  return element
}
