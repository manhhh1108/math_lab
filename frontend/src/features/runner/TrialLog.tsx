import { useState, type FormEvent } from 'react'
import { MAX_TRIALS } from '../../contracts/index.ts'
import { useProperty } from '../../core/react/useProperty.ts'
import type { ExperimentRunner } from '../../core/runner/ExperimentRunner.ts'
import { buttonClass, inputClass, panelClass } from '../ui.ts'
import { TrialTable } from './TrialTable.tsx'

/** Nhật ký thử nghiệm: ghi lại từng lần thử rồi so sánh để tìm quy luật. */
export function TrialLog({ runner }: { runner: ExperimentRunner }) {
  const step = useProperty(runner.step)
  const trials = useProperty(runner.trials)
  const [note, setNote] = useState('')
  if (step === 'predict' || (step === 'done' && trials.length === 0)) return null

  function record(event: FormEvent) {
    event.preventDefault()
    runner.recordTrial(note)
    setNote('')
  }

  return (
    <section aria-label="Nhật ký thử nghiệm" className={`${panelClass} flex flex-col gap-3`}>
      <h2 className="text-lg font-semibold">Nhật ký thử nghiệm</h2>
      {trials.length > 0 && <TrialTable trials={trials} />}
      {step !== 'done' && (
        <form onSubmit={record} className="flex flex-wrap items-center gap-3">
          <input
            value={note}
            onChange={(event) => setNote(event.target.value)}
            maxLength={200}
            aria-label="Nhận xét của lần thử này"
            placeholder="Em thấy gì? (không bắt buộc)"
            className={`${inputClass} min-w-48 grow`}
          />
          <button type="submit" disabled={trials.length >= MAX_TRIALS} className={buttonClass}>
            Ghi lại lần thử
          </button>
        </form>
      )}
      {trials.length === 0 && (
        <p className="text-sm text-muted">
          Ghi ít nhất hai lần thử để so sánh. Số thay đổi so với lần trước sẽ được tô đậm.
        </p>
      )}
    </section>
  )
}
