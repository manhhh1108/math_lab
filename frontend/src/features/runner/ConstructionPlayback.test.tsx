import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { expect, it, vi } from 'vitest'
import { ExperimentSpecSchema, LINEAR_FUNCTION_SPEC, MIDLINE_SPEC } from '../../contracts/index.ts'
import type { ExperimentRunner } from '../../core/runner/ExperimentRunner.ts'
import { ConstructionPlayback } from './ConstructionPlayback.tsx'

function show(sample: unknown) {
  const showConstructionSteps = vi.fn()
  const runner = { spec: ExperimentSpecSchema.parse(sample), showConstructionSteps }
  render(<ConstructionPlayback runner={runner as unknown as ExperimentRunner} />)
  return showConstructionSteps
}

it('đi từng bước dựng rồi hiện lại cả hình', async () => {
  const shown = show(MIDLINE_SPEC)
  const click = (name: string) => userEvent.click(screen.getByRole('button', { name }))

  await click('Xem lại cách dựng')
  expect(screen.getByRole('status')).toHaveTextContent('Bước 1/11: Lấy điểm A.')
  expect(screen.getByRole('button', { name: 'Bước trước' })).toBeDisabled()
  expect(shown).toHaveBeenLastCalledWith(1)

  await click('Bước sau')
  await click('Bước sau')
  await click('Bước sau')
  expect(screen.getByRole('status')).toHaveTextContent('Bước 4/11: Nối thành tam giác ABC.')
  expect(shown).toHaveBeenLastCalledWith(4)

  await click('Hiện cả hình')
  expect(shown).toHaveBeenLastCalledWith(null)
  expect(screen.getByRole('button', { name: 'Xem lại cách dựng' })).toBeVisible()
})

it('bài không phải hình học phẳng thì không có nút này', () => {
  show(LINEAR_FUNCTION_SPEC)
  expect(screen.queryByRole('button')).toBeNull()
})
