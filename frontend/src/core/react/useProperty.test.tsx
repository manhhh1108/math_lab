import { act, render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { batch } from '../state/batch.ts'
import { DerivedProperty } from '../state/DerivedProperty.ts'
import { Property } from '../state/Property.ts'
import { useProperty } from './useProperty.ts'

function Readout({ property }: { property: Property<number> }) {
  const value = useProperty(property)
  return <output data-testid="value">{value}</output>
}

describe('useProperty', () => {
  it('hiển thị giá trị hiện tại của Property', () => {
    render(<Readout property={new Property(7)} />)
    expect(screen.getByTestId('value')).toHaveTextContent('7')
  })

  it('vẽ lại khi Property đổi giá trị từ bên ngoài React', () => {
    const property = new Property(0)
    render(<Readout property={property} />)

    act(() => {
      property.value = 42
    })

    expect(screen.getByTestId('value')).toHaveTextContent('42')
  })

  it('theo được DerivedProperty cập nhật trong batch', () => {
    const base = new Property(2)
    const double = new DerivedProperty([base], (x) => x * 2)
    render(<Readout property={double} />)
    expect(screen.getByTestId('value')).toHaveTextContent('4')

    act(() => {
      batch(() => {
        base.value = 5
      })
    })

    expect(screen.getByTestId('value')).toHaveTextContent('10')
  })

  it('huỷ đăng ký khi thành phần bị gỡ khỏi cây (chống rò rỉ bộ nhớ)', () => {
    const property = new Property(1)
    const { unmount } = render(<Readout property={property} />)
    expect(property.listenerCount).toBeGreaterThan(0)

    unmount()

    expect(property.listenerCount).toBe(0)
  })
})
