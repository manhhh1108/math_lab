import type { Engine } from '../../contracts/index.ts'
import type { ExperimentSummary } from './experimentApi.ts'

const COVERS: Record<number, string> = {
  6: 'bg-grade-6',
  7: 'bg-grade-7',
  8: 'bg-grade-8',
  9: 'bg-grade-9',
}

/** Hình vẽ trên bìa, khung 120 × 60. */
const ART: Record<Engine, string[]> = {
  graph2d: ['M8 46H112', 'M60 4V58', 'M20 58L104 10'],
  geometry2d: ['M46 6L18 54H102Z', 'M32 30H74'],
  solid3d: ['M34 22H76V56H34Z', 'M34 22L50 6H92V40L76 56', 'M76 22L92 6'],
  statistics: ['M10 56H110', 'M20 56V34H36V56', 'M46 56V12H62V56', 'M72 56V24H88V56'],
  probability: ['M40 10H80V50H40Z', 'M50 20h.1', 'M70 20h.1', 'M60 30h.1', 'M50 40h.1', 'M70 40h.1'],
  algebra: ['M60 12V54', 'M44 54H76', 'M22 16H98', 'M22 16L10 38H34Z', 'M98 16L86 38H110Z'],
}

/** Lớp 9 học parabol và hình trụ nên có hình riêng. */
const GRADE_9_ART: Partial<Record<Engine, string[]>> = {
  graph2d: ['M8 46H112', 'M60 4V58', 'M34 6C46 59 74 59 86 6', 'M22 24H98'],
  solid3d: ['M38 12V48C38 59 82 59 82 48V12', 'M38 12C38 1 82 1 82 12C82 23 38 23 38 12'],
}

/** Một bài trong thư viện, trình bày như quyển vở có nhãn. */
export function ExperimentCard({
  item: { title, description, grade, engine },
  onOpen,
}: {
  item: ExperimentSummary
  onOpen: () => void
}) {
  return (
    <button
      type="button"
      onClick={onOpen}
      className={`${COVERS[grade]} flex h-full w-full flex-col rounded-l-sm rounded-r-2xl border-l-8 border-black/25 p-4 text-left text-white transition-transform hover:-translate-y-1 motion-reduce:transition-none`}
    >
      <svg viewBox="0 0 120 60" aria-hidden="true" className="mx-auto h-28 w-full">
        {((grade === 9 && GRADE_9_ART[engine]) || ART[engine]).map((path) => (
          <path
            key={path}
            d={path}
            fill="none"
            stroke="currentColor"
            strokeWidth={path.endsWith('h.1') ? 6 : 2}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        ))}
      </svg>
      <span className="mt-4 block w-full grow rounded-md bg-white p-3 text-[#2b2350]">
        <span className="block text-sm text-[#5c567f]">Toán lớp {grade}</span>
        <span className="mt-0.5 block font-display text-lg leading-snug font-semibold">{title}</span>
        {description && (
          <span className="mt-1 block text-sm leading-relaxed text-[#5c567f]">{description}</span>
        )}
      </span>
    </button>
  )
}
