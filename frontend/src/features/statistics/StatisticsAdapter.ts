import { AXIS_START_PARAMETER, type ParameterValues, type Scene } from '../../contracts/index.ts'
import type { Measurement } from '../../core/engine/EngineAdapter.ts'
import { formatNumber } from '../../core/format.ts'
import {
  frequencies,
  groupIntoBins,
  mean,
  median,
  modes,
  parseData,
  range,
  stdDev,
  variance,
} from '../../core/statistics/statistics.ts'
import { barChart, lineChart, pieChart, type ChartItem } from '../stage/charts.ts'
import { button, html } from '../stage/dom.ts'
import { StageAdapter } from '../stage/StageAdapter.ts'

export type StatisticsScene = Extract<Scene, { engine: 'statistics' }>
type ChartKind = StatisticsScene['charts'][number]
type Measure = StatisticsScene['measures'][number]

export interface StatisticsSnapshot {
  values: number[]
  chart: ChartKind
  axisStart: number
}

const CHART_NAMES: Record<ChartKind, string> = {
  bar: 'Biểu đồ cột',
  pie: 'Biểu đồ hình quạt tròn',
  histogram: 'Biểu đồ ghép nhóm',
  line: 'Biểu đồ đoạn thẳng',
  frequencyTable: 'Bảng tần số',
}

const MEASURES: Record<Measure, [string, (values: number[]) => string]> = {
  mean: ['Số trung bình', (values) => formatNumber(mean(values), 2)],
  median: ['Trung vị', (values) => formatNumber(median(values), 2)],
  mode: [
    'Mốt',
    (values) =>
      modes(values)
        .map((each) => formatNumber(each))
        .join('; ') || 'Không có',
  ],
  range: ['Khoảng biến thiên', (values) => formatNumber(range(values), 2)],
  variance: ['Phương sai', (values) => formatNumber(variance(values), 2)],
  stdDev: ['Độ lệch chuẩn', (values) => formatNumber(stdDev(values), 2)],
}

/** Nhập dữ liệu, đổi loại biểu đồ và điểm bắt đầu của trục đứng. */
export class StatisticsAdapter extends StageAdapter<StatisticsScene, StatisticsSnapshot> {
  private values: number[] = []
  private chart: ChartKind = 'bar'
  /** `null`: đề không cho đổi trục. */
  private axisStart: number | null = null

  update(patch: ParameterValues): void {
    const start = patch[AXIS_START_PARAMETER]
    if (typeof start !== 'number') return
    this.axisStart = start
    this.refresh()
  }

  getState(): StatisticsSnapshot {
    return { values: [...this.values], chart: this.chart, axisStart: this.axisStart ?? 0 }
  }

  measure(): Measurement[] {
    if (this.values.length === 0) return []
    const rows = this.scene.measures.map((name) => {
      const [label, compute] = MEASURES[name]
      return { label, value: compute(this.values) }
    })
    const lowest = Math.min(...this.values) - (this.axisStart ?? 0)
    if (this.axisStart !== null && this.chart === 'bar' && lowest > 0) {
      const highest = Math.max(...this.values) - this.axisStart
      rows.push({
        label: 'Trên hình, cột cao nhất gấp cột thấp nhất',
        value: `${formatNumber(highest / lowest, 2)} lần`,
      })
    }
    return rows
  }

  protected start(): void {
    const { charts, dataset, allowStudentInput } = this.scene
    this.values = [...dataset.values]
    this.chart = charts[0]!
    this.axisStart = null
    const tabs = charts.map((chart) =>
      button(CHART_NAMES[chart], () => {
        this.chart = chart
        markCurrent()
        this.interacted()
      }),
    )
    const markCurrent = () =>
      tabs.forEach((tab, i) => tab.setAttribute('aria-pressed', String(charts[i] === this.chart)))
    markCurrent()
    this.controls.replaceChildren(
      ...(charts.length > 1 ? tabs : []),
      ...(allowStudentInput ? [this.dataForm()] : []),
    )
  }

  protected draw(): Node[] {
    const { label, categories } = this.scene.dataset
    if (this.values.length === 0) {
      return [html('p', 'text-center', 'Hãy nhập số liệu để xem biểu đồ.')]
    }
    const items: ChartItem[] = categories.length
      ? categories.map((name, i) => ({ label: name, value: this.values[i] ?? 0 }))
      : frequencies(this.values).map(({ value, count }) => ({
          label: formatNumber(value),
          value: count,
        }))
    const summary = html(
      'dl',
      'flex flex-wrap justify-around gap-x-4 gap-y-1 text-center text-sm',
      ...this.measure().map((row) =>
        html(
          'div',
          '',
          html('dt', 'text-[#5c567f]', row.label),
          html('dd', 'text-lg font-semibold', row.value),
        ),
      ),
    )
    return [this.drawChart(items, label), ...(this.showResults ? [summary] : [])]
  }

  private drawChart(items: ChartItem[], title: string): Node {
    const options = { title, axisStart: this.axisStart ?? 0 }
    switch (this.chart) {
      case 'bar':
        return barChart(items, options)
      case 'line':
        return lineChart(items, options)
      case 'pie':
        return pieChart(items, title)
      case 'histogram':
        return barChart(
          groupIntoBins(this.values, 5).map(({ from, to, count }) => ({
            label: `${formatNumber(from, 1)}–${formatNumber(to, 1)}`,
            value: count,
          })),
          { title, touching: true },
        )
      case 'frequencyTable': {
        const cell = (tag: 'th' | 'td', text: string) =>
          html(tag, 'border border-[#cbd4f2] px-3 py-1', text)
        return html(
          'table',
          'mx-auto text-center',
          html('caption', 'pb-2 font-semibold', title),
          html('tr', '', cell('th', 'Giá trị'), cell('th', 'Tần số')),
          ...items.map((item) =>
            html('tr', '', cell('td', item.label), cell('td', formatNumber(item.value))),
          ),
        )
      }
    }
  }

  private dataForm(): HTMLElement {
    const input = html(
      'input',
      'min-h-11 w-64 max-w-full rounded-lg border border-[#cbd4f2] bg-white px-3 py-2 text-sm',
    )
    input.setAttribute('aria-label', 'Số liệu của em')
    input.placeholder = 'Ví dụ: 7,5; 8; 9'
    const submit = button('Vẽ biểu đồ', () => {})
    submit.type = 'submit'
    const form = html('form', 'flex flex-wrap justify-center gap-2', input, submit)
    form.addEventListener('submit', (event) => {
      event.preventDefault()
      const { length } = this.scene.dataset.categories
      const values = parseData(input.value)
      if (!values || (length > 0 && values.length !== length)) {
        const wanted = length > 0 ? `đúng ${length} số` : 'các số'
        input.setCustomValidity(`Hãy nhập ${wanted}, cách nhau bằng dấu ;`)
        input.reportValidity()
        return
      }
      this.values = values
      this.interacted()
    })
    // Trình duyệt chặn gửi lại khi còn lỗi cũ, nên xoá lỗi ngay khi học sinh sửa.
    input.addEventListener('input', () => input.setCustomValidity(''))
    return form
  }
}
