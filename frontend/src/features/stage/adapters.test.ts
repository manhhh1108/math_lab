import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { fireEvent, screen } from '@testing-library/react'
import {
  BALANCE_SPEC,
  DICE_SPEC,
  MISLEADING_CHART_SPEC,
  PYTHAGORAS_SPEC,
  SQUARE_OF_SUM_SPEC,
} from '../../contracts/index.ts'
import { AlgebraAdapter, type AlgebraScene } from '../algebra/AlgebraAdapter.ts'
import { ProbabilityAdapter, type ProbabilityScene } from '../probability/ProbabilityAdapter.ts'
import { StatisticsAdapter, type StatisticsScene } from '../statistics/StatisticsAdapter.ts'
import { niceStep } from './charts.ts'

let container: HTMLDivElement
beforeEach(() => {
  container = document.createElement('div')
  document.body.append(container)
})
afterEach(() => container.remove())

const click = (name: string | RegExp) => fireEvent.click(screen.getByRole('button', { name }))

it('bước chia trục tròn trịa', () => {
  expect([10, 100, 0.2, 7].map((span) => niceStep(span))).toEqual([5, 50, 0.05, 2])
})

describe('ProbabilityAdapter', () => {
  const start = (changes: Partial<ProbabilityScene> = {}) => {
    const adapter = new ProbabilityAdapter()
    adapter.mount(container, { ...(DICE_SPEC.scene as ProbabilityScene), seed: 1, ...changes })
    return adapter
  }

  it('gieo, báo thao tác và không vượt quá số lần cho phép', () => {
    const adapter = start({ maxTrials: 100 })
    const listener = vi.fn()
    adapter.onInteraction(listener)
    click('Gieo 10 lần')
    expect(adapter.getState().total).toBe(10)
    expect(listener).toHaveBeenCalledOnce()
    expect(screen.getByRole('button', { name: 'Gieo 100 lần' })).toBeDisabled()

    click('Lượt mới')
    expect(adapter.getState().total).toBe(0)
    expect(screen.getByRole('button', { name: 'Gieo 100 lần' })).toBeEnabled()
  })

  it('khoá nút và giấu xác suất khi học sinh đang dự đoán', () => {
    const adapter = start()
    expect(container).toHaveTextContent('Xác suất 16,7%')
    adapter.setAccess({ canInteract: false, showResults: false })
    expect(container).not.toHaveTextContent('Xác suất')
    expect(screen.getByRole('button', { name: 'Gieo 1 lần' })).toBeDisabled()
  })

  it('không đặt hạt giống thì mỗi em một kết quả', () => {
    const seeds = [start({ seed: undefined }), start({ seed: undefined })].map(
      (adapter) => adapter.getState().seed,
    )
    expect(seeds[0]).not.toBe(seeds[1])
  })

  it('đo được tần số của từng mặt để ghi nhật ký', () => {
    const adapter = start()
    click('Gieo 1.000 lần')
    expect(adapter.measure()[0]).toEqual({ label: 'Số lần thử', value: '1.000' })
    expect(adapter.measure()).toHaveLength(7)
  })
})

describe('StatisticsAdapter', () => {
  const start = (changes: Partial<StatisticsScene> = {}) => {
    const adapter = new StatisticsAdapter()
    adapter.mount(container, { ...(MISLEADING_CHART_SPEC.scene as StatisticsScene), ...changes })
    return adapter
  }

  it('trục bắt đầu từ 90 làm cột cao nhất trông gấp 5 lần', () => {
    const adapter = start()
    adapter.update({ axisStart: 0 })
    expect(adapter.measure()[0]!.value).toBe('1,09 lần')
    adapter.update({ axisStart: 90 })
    expect(adapter.measure()[0]!.value).toBe('5 lần')
  })

  it('vẽ từ số liệu học sinh nhập và tính số đặc trưng', () => {
    const adapter = start({
      dataset: { label: 'Điểm', categories: [], values: [] },
      measures: ['mean', 'mode'],
      allowStudentInput: true,
    })
    expect(container).toHaveTextContent('Hãy nhập số liệu')
    const input = screen.getByLabelText<HTMLInputElement>('Số liệu của em')

    fireEvent.change(input, { target: { value: 'bảy' } })
    fireEvent.submit(input.form!)
    expect(input.validationMessage).toMatch(/cách nhau bằng dấu ;/)

    fireEvent.input(input, { target: { value: '7,5; 8; 8; 9' } })
    fireEvent.submit(input.form!)
    expect(adapter.measure().map(({ value }) => value)).toEqual(['8,13', '8'])
  })

  it('đổi được mọi loại biểu đồ', () => {
    const adapter = start({ charts: ['bar', 'pie', 'line', 'histogram', 'frequencyTable'] })
    for (const name of ['Biểu đồ hình quạt tròn', 'Biểu đồ đoạn thẳng', 'Biểu đồ ghép nhóm']) {
      click(name)
      expect(screen.getByRole('img')).toBeInTheDocument()
    }
    click('Bảng tần số')
    expect(screen.getByRole('table')).toHaveTextContent('Lớp 7A92')
    expect(adapter.getState().chart).toBe('frequencyTable')
  })
})

describe('AlgebraAdapter', () => {
  const start = (scene: unknown) => {
    const adapter = new AlgebraAdapter()
    adapter.mount(container, scene as AlgebraScene)
    return adapter
  }

  it('cân lệch khi chỉ bớt một bên, thăng bằng lại khi bớt cả hai', () => {
    const adapter = start(BALANCE_SPEC.scene)
    click('Đĩa trái: bớt một quả cân')
    expect(screen.getByRole('img', { name: /đĩa phải nặng hơn/ })).toBeInTheDocument()
    click('Đĩa phải: bớt một quả cân')
    expect(screen.getByRole('img', { name: 'Cân thăng bằng' })).toBeInTheDocument()
    expect(adapter.getState().equation).toBe('3x + 1 = x + 9')

    adapter.reset()
    expect(adapter.getState().equation).toBe('3x + 2 = x + 10')
  })

  it('đo diện tích theo a và b', () => {
    const adapter = start(SQUARE_OF_SUM_SPEC.scene)
    adapter.update({ a: 4, b: 3 })
    expect(adapter.measure().map(({ value }) => value)).toEqual(['16', '9', '24', '49'])
  })

  it('tên phần còn trống đổi từ c² thành a² và b²', () => {
    const adapter = start(PYTHAGORAS_SPEC.scene)
    expect(container).toHaveTextContent('c²')
    adapter.update({ unfold: 100 })
    expect(container).toHaveTextContent('a²b²')
  })
})
