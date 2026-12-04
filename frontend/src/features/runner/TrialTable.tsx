import type { Trial } from '../../contracts/index.ts'

/** Bảng so sánh các lần thử; học sinh và giáo viên cùng xem. */
export function TrialTable({ trials }: { trials: readonly Trial[] }) {
  const cells = trials.map(
    ({ inputs, results }) =>
      new Map([...inputs, ...results].map(({ label, value }) => [label, value])),
  )
  // Số cột có thể khác nhau giữa các lần, ví dụ lần có giao điểm và lần không có.
  const columns = [...new Set(cells.flatMap((row) => [...row.keys()]))]
  const hasNotes = trials.some(({ note }) => note)

  return (
    <div className="overflow-x-auto">
      <table className="w-full text-left text-sm">
        <thead>
          <tr className="border-b-2 border-rule">
            <th className="p-2">Lần</th>
            {columns.map((column) => (
              <th key={column} className="p-2">
                {column}
              </th>
            ))}
            {hasNotes && <th className="p-2">Nhận xét</th>}
          </tr>
        </thead>
        <tbody className="divide-y divide-rule">
          {cells.map((row, index) => (
            <tr key={index}>
              <td className="p-2">{index + 1}</td>
              {columns.map((column) => {
                const value = row.get(column) ?? ''
                const changed = index > 0 && value !== (cells[index - 1]!.get(column) ?? '')
                return (
                  <td
                    key={column}
                    className={`p-2 tabular-nums ${changed ? 'font-semibold text-accent' : ''}`}
                  >
                    {value}
                  </td>
                )
              })}
              {hasNotes && <td className="p-2">{trials[index]!.note}</td>}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
