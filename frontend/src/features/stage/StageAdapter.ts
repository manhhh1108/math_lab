import type { ParameterValues } from '../../contracts/index.ts'
import type { AdapterAccess, EngineAdapter, Measurement } from '../../core/engine/EngineAdapter.ts'
import { html } from './dom.ts'

/**
 * Phần chung của các bộ mô phỏng vẽ bằng HTML và SVG: một hàng nút giữ nguyên và
 * một hình vẽ lại mỗi khi có thay đổi.
 *
 * Nút không được tạo lại, nếu không người dùng bàn phím sẽ mất vị trí sau mỗi lần bấm.
 */
export abstract class StageAdapter<TScene, TSnapshot> implements EngineAdapter<
  TScene,
  TSnapshot
> {
  protected scene!: TScene
  protected showResults = true
  protected readonly controls = html('fieldset', 'flex flex-wrap justify-center gap-2')
  private readonly figure = html('div', 'w-full')
  private container: HTMLElement | null = null
  private listener: () => void = () => {}

  mount(container: HTMLElement, scene: TScene): void {
    this.destroy()
    this.scene = scene
    this.container = container
    // Khung chung chặn cuộn trang vì phải kéo hình; ở đây chỉ bấm nút nên cho cuộn.
    container.style.touchAction = 'pan-y'
    container.append(
      html(
        'div',
        'flex min-h-full flex-col items-center justify-center gap-3 p-4 text-[#2b2350]',
        this.controls,
        this.figure,
      ),
    )
    this.start()
    this.refresh()
  }

  abstract update(patch: ParameterValues): void
  abstract getState(): TSnapshot
  abstract measure(): Measurement[]

  reset(): void {
    this.start()
    this.refresh()
  }

  destroy(): void {
    if (this.container) {
      this.container.style.touchAction = ''
      this.container.replaceChildren()
    }
    this.container = null
    this.listener = () => {}
  }

  setAccess({ canInteract, showResults }: AdapterAccess): void {
    this.controls.disabled = !canInteract
    this.showResults = showResults
    this.refresh()
  }

  onInteraction(listener: () => void): void {
    this.listener = listener
  }

  /** Đưa trạng thái về đúng đề bài và dựng các nút. */
  protected abstract start(): void
  protected abstract draw(): Node[]

  protected refresh(): void {
    if (this.container) this.figure.replaceChildren(...this.draw())
  }

  /** Học sinh vừa làm xong một thao tác trên hình. */
  protected interacted(): void {
    this.refresh()
    this.listener()
  }
}
