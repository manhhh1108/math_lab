import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import type { AnswerValue, Question } from '../../contracts/index.ts'
import { QuestionView } from './QuestionView.tsx'

const QUESTION: Question = {
  id: 'canh',
  type: 'numeric',
  prompt: 'Cạnh dài bao nhiêu?',
  unit: 'cm',
}

function show(raw: string | null) {
  const value: AnswerValue | null = raw === null ? null : { type: 'numeric', raw }
  render(<QuestionView question={QUESTION} value={value} disabled={false} onAnswer={() => {}} />)
}

describe('QuestionView – ô trả lời số', () => {
  it('cho em thấy máy đã đọc đáp án thành số nào, kể cả khi gõ kèm đơn vị', () => {
    show('9 cm')
    expect(screen.getByText('Máy đọc được: 9 cm')).toBeInTheDocument()
  })

  it('đọc đúng số thập phân kiểu Việt Nam', () => {
    show('52.5')
    expect(screen.getByText('Máy đọc được: 52,5 cm')).toBeInTheDocument()
  })

  it('nhắc cách gõ khi máy chưa đọc được, không nói đúng hay sai', () => {
    show('chín')
    const hint = screen.getByText(/chưa đọc được/i)
    expect(hint).toHaveTextContent(/ví dụ 9 hoặc 3,5/)
    expect(hint).not.toHaveTextContent(/đúng|sai/i)
  })

  it('chưa gõ gì thì chưa nhắc gì', () => {
    show(null)
    expect(screen.queryByText(/máy/i)).not.toBeInTheDocument()
  })
})
