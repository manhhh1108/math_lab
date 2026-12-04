import {
  SOLID_DIMENSIONS,
  UNFOLD_PARAMETER,
  type ParameterValues,
  type Scene,
} from '../../contracts/index.ts'
import type { AdapterAccess, EngineAdapter, Measurement } from '../../core/engine/EngineAdapter.ts'
import { formatNumber } from '../../core/format.ts'
import { buildSolid, measureSolid, unfold, type SolidMeasures } from '../../core/solid/solid.ts'
import { SolidView, VIEWPOINT } from './SolidView.ts'

export type Solid3DScene = Extract<Scene, { engine: 'solid3d' }>

export interface Solid3DSnapshot extends SolidMeasures {
  dimensions: Record<string, number>
  /** 0 là gấp kín, 1 là trải phẳng. */
  unfolded: number
}

/** Thời gian (ms) để phần còn lại của chuyển động trải hình giảm đi khoảng 63%. */
const EASE_MS = 220

/**
 * Bộ mô phỏng hình không gian (ADR-0002 §2.3).
 *
 * Hình học nằm ở `core/solid`, vẽ nằm ở {@link SolidView}. Lớp này chỉ nối hai bên:
 * đổi kích thước, cho hình trải dần và hiện số đo.
 */
export class Solid3DAdapter implements EngineAdapter<Solid3DScene, Solid3DSnapshot> {
  private scene: Solid3DScene | null = null
  private view: SolidView | null = null
  private root: HTMLDivElement | null = null
  private panel: HTMLDListElement | null = null
  private dimensions: Record<string, number> = {}
  private target = 0
  private shown = 0
  private frame = 0

  mount(container: HTMLElement, scene: Solid3DScene): void {
    this.destroy()
    this.scene = scene
    this.dimensions = { ...scene.dimensions }
    // Bảng số đo nằm trên, hình nằm dưới: không bao giờ che nhau, kể cả trên điện thoại.
    this.root = document.createElement('div')
    this.root.className = 'flex h-full flex-col'
    container.append(this.root)
    if (scene.showMeasurements) {
      this.panel = document.createElement('dl')
      this.panel.className =
        'flex justify-around gap-2 px-3 pt-2 text-center text-xs text-[#5c567f] sm:text-sm'
      this.root.append(this.panel)
    }
    const stage = document.createElement('div')
    stage.className = 'min-h-0 grow'
    this.root.append(stage)
    this.view = new SolidView(stage)
    this.redraw()
  }

  update(patch: ParameterValues): void {
    if (!this.scene) return
    const known: readonly string[] = SOLID_DIMENSIONS[this.scene.solid]
    for (const [key, value] of Object.entries(patch)) {
      if (known.includes(key) && typeof value === 'number' && value > 0) {
        this.dimensions[key] = value
      }
    }
    const wanted = patch[UNFOLD_PARAMETER]
    if (wanted !== undefined && this.scene.allowNetAnimation) {
      const portion = typeof wanted === 'boolean' ? Number(wanted) : Number(wanted) / 100
      this.target = Math.min(1, Math.max(0, portion))
    }
    this.redraw()
  }

  getState(): Solid3DSnapshot {
    return {
      dimensions: { ...this.dimensions },
      unfolded: this.target,
      ...this.measures(),
    }
  }

  reset(): void {
    this.dimensions = { ...this.scene?.dimensions }
    this.target = 0
    this.redraw()
  }

  destroy(): void {
    cancelAnimationFrame(this.frame)
    this.frame = 0
    this.view?.dispose()
    this.root?.remove()
    this.root = null
    this.view = null
    this.panel = null
    this.scene = null
    this.target = 0
    this.shown = 0
  }

  /** Xoay hình không lộ đáp án nên luôn cho phép; chỉ ẩn số đo khi đang dự đoán. */
  setAccess({ showResults }: AdapterAccess): void {
    if (this.panel) this.panel.style.visibility = showResults ? 'visible' : 'hidden'
  }

  measure(): Measurement[] {
    // Đề tắt số đo để học sinh tự tính thì nhật ký cũng không được ghi hộ.
    if (!this.scene?.showMeasurements) return []
    const { lateral, total, volume } = this.measures()
    const row = (label: string, amount: number) => ({ label, value: formatNumber(amount, 2) })
    return [
      ...(this.scene.solid === 'sphere'
        ? [row('Diện tích mặt cầu', total)]
        : [row('Diện tích xung quanh', lateral), row('Diện tích toàn phần', total)]),
      row('Thể tích', volume),
    ]
  }

  /* ------------------------------------------------------------- Nội bộ */

  private measures(): SolidMeasures {
    return this.scene
      ? measureSolid(this.scene.solid, this.dimensions)
      : { lateral: 0, total: 0, volume: 0 }
  }

  private redraw(): void {
    this.showMeasures()
    this.drawSolid()
    if (this.shown !== this.target && !this.frame) {
      this.frame = requestAnimationFrame((now) => this.animate(now, now))
    }
  }

  /** Mỗi khung hình đi thêm một phần quãng đường còn lại, nên hình dừng êm. */
  private animate(now: number, previous: number): void {
    const left = this.target - this.shown
    const still = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    this.shown =
      still || Math.abs(left) < 0.002
        ? this.target
        : this.shown + left * (1 - Math.exp((previous - now) / EASE_MS))
    this.drawSolid()
    this.frame =
      this.shown === this.target
        ? 0
        : requestAnimationFrame((next) => this.animate(next, now))
  }

  private drawSolid(): void {
    if (!this.scene || !this.view) return
    const solid = buildSolid(this.scene.solid, this.dimensions)
    this.view.draw(solid, unfold(solid, this.shown, VIEWPOINT))
  }

  private showMeasures(): void {
    if (!this.panel || !this.scene) return
    this.panel.replaceChildren(
      ...this.measure().map(({ label, value }) => {
        const group = document.createElement('div')
        const term = document.createElement('dt')
        const detail = document.createElement('dd')
        term.textContent = label
        detail.textContent = value
        detail.className = 'text-base font-semibold text-[#2b2350] tabular-nums sm:text-lg'
        group.append(term, detail)
        return group
      }),
    )
  }
}
