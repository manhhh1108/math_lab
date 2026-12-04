import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { expect, it } from 'vitest'
import { ThalesDemo } from './ThalesDemo.tsx'

it('điểm M di chuyển bằng bàn phím, góc AMB vẫn là 90 độ', async () => {
  render(<ThalesDemo />)
  const point = screen.getByRole('slider', { name: 'Vị trí điểm M' })
  const before = point.getAttribute('cx')

  point.focus()
  await userEvent.keyboard('{ArrowLeft}{ArrowLeft}')

  expect(point.getAttribute('cx')).not.toBe(before)
  expect(screen.getByText('90°')).toBeInTheDocument()
})
