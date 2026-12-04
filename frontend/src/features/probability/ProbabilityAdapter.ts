import type { Scene } from '../../contracts/index.ts'
import type { Measurement } from '../../core/engine/EngineAdapter.ts'
import { formatNumber } from '../../core/format.ts'
import { RepeatedTrial } from '../../core/probability/RepeatedTrial.ts'
import {
  barChart,
  chartTitle,
  PLOT,
  polyline,
  referenceLine,
  verticalAxis,
} from '../stage/charts.ts'
import { button, drawing, html, svgText } from '../stage/dom.ts'
import { StageAdapter } from '../stage/StageAdapter.ts'

export type ProbabilityScene = Extract<Scene, { engine: 'probability' }>

export interface ProbabilitySnapshot {
  seed: number
  total: number
  counts: readonly number[]
}

const VERBS: Record<ProbabilityScene['trial'], string> = {
  coin: 'Tung',
  die: 'Gieo',
  spinner: 'Quay',
  drawBall: 'Rút',
}

const percent = (value: number) => `${formatNumber(value * 100, 1)}%`
const wholePercent = (value: number) => `${formatNumber(value * 100, 0)}%`

/** Hai biểu đồ nằm cạnh nhau, trên điện thoại thì xếp chồng. */
const SIZE = { width: 340, height: 240 }

/** Lặp lại phép thử nhiều lần và xem tần số tương đối tiến dần về xác suất. */
export class ProbabilityAdapter extends StageAdapter<ProbabilityScene, ProbabilitySnapshot> {
  private seed = 0
  private trial = new RepeatedTrial(2, 0)
  private selected = 0
  private rolls: { times: number; element: HTMLButtonElement }[] = []

  /** Mọi thao tác nằm trên hình nên không có tham số nào. */
  update(): void {}

  getState(): ProbabilitySnapshot {
    return { seed: this.seed, total: this.trial.total, counts: this.trial.counts }
  }

  measure(): Measurement[] {
    const { total, counts } = this.trial
    return [
      { label: 'Số lần thử', value: formatNumber(total) },
      ...this.scene.outcomes.map(({ label }, i) => ({
        label,
        value: total === 0 ? '' : percent(counts[i]! / total),
      })),
    ]
  }

  protected start(): void {
    const { outcomes, trial, maxTrials, seed } = this.scene
    this.seed = seed ?? crypto.getRandomValues(new Uint32Array(1))[0]!
    this.trial = new RepeatedTrial(outcomes.length, this.seed)
    this.selected = 0
    this.rolls = [1, 10, 100, 1000, 10_000]
      .filter((times) => times <= maxTrials)
      .map((times) => ({
        times,
        element: button(`${VERBS[trial]} ${formatNumber(times)} lần`, () => {
          this.trial.run(times)
          this.interacted()
        }),
      }))
    this.controls.replaceChildren(
      ...this.rolls.map(({ element }) => element),
      button('Lượt mới', () => {
        this.trial.clear()
        this.refresh()
      }),
    )
  }

  protected draw(): Node[] {
    const { outcomes, maxTrials, showTheoreticalProbability } = this.scene
    const { total, counts, last } = this.trial
    for (const { times, element } of this.rolls) element.disabled = total + times > maxTrials

    const status = html(
      'p',
      'mb-2 text-center text-sm',
      last === null
        ? 'Chưa thử lần nào.'
        : `Đã thử ${formatNumber(total)} lần. Lần cuối ra "${outcomes[last]!.label}".`,
    )
    status.setAttribute('role', 'status')

    const frequencies = counts.map((count) => (total === 0 ? 0 : count / total))
    const expected = 1 / outcomes.length
    const showExpected = showTheoreticalProbability && this.showResults
    const bars = barChart(
      outcomes.map(({ label }, i) => ({
        label,
        value: frequencies[i]!,
        text: total === 0 ? '' : percent(frequencies[i]!),
        selected: i === this.selected,
      })),
      {
        ...SIZE,
        title: 'Tần số tương đối',
        axisEnd: Math.max(expected, ...frequencies),
        format: wholePercent,
        ...(showExpected
          ? { reference: { value: expected, label: `Xác suất ${percent(expected)}` } }
          : {}),
        onSelect: (index) => {
          this.selected = index
          this.refresh()
        },
      },
    )
    const convergence = this.drawConvergence(showExpected ? expected : null)
    return [status, html('div', 'grid gap-3 sm:grid-cols-2', bars, convergence)]
  }

  /**
   * Đường tần số tương đối theo số lần thử. Trên trục ngang, mỗi vạch gấp 10 lần vạch
   * trước, nên thấy được cả lúc đầu dao động mạnh lẫn lúc sau ổn định.
   */
  private drawConvergence(expected: number | null): Node {
    const { width, height } = SIZE
    const { history } = this.trial
    const decades = Math.ceil(Math.log10(Math.max(10, this.scene.maxTrials)))
    const { nodes, y } = verticalAxis(width, height, 0, 1, wholePercent)
    const x = (total: number) =>
      PLOT.left + 6 + (Math.log10(total) / decades) * (width - PLOT.left - PLOT.right - 26)
    const title = `"${this.scene.outcomes[this.selected]!.label}" qua các lần thử`
    return drawing(
      width,
      height,
      title,
      chartTitle(title),
      ...nodes,
      ...Array.from({ length: decades + 1 }, (_, power) =>
        svgText(formatNumber(10 ** power), x(10 ** power), height - 10, { 'font-size': 12 }),
      ),
      ...(expected === null ? [] : [referenceLine(width, y(expected))]),
      polyline(
        history
          .map(({ total, counts }) => `${x(total)},${y(counts[this.selected]! / total)}`)
          .join(' '),
      ),
    )
  }
}
