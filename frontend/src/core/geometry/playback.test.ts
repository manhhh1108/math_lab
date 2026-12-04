import { expect, it } from 'vitest'
import { ExperimentSpecSchema, MIDLINE_SPEC, SAMPLE_SPECS } from '../../contracts/index.ts'
import type { ConstructionStep } from '../../contracts/index.ts'
import { describeConstruction } from './playback.ts'

const step = (
  id: string,
  type: ConstructionStep['type'],
  inputs: string[] = [],
  extra: Partial<ConstructionStep> = {},
): ConstructionStep => ({ id, type, inputs, options: {}, locked: false, ...extra })

it('kể lại cách dựng đường trung bình bằng lời', () => {
  const { scene } = ExperimentSpecSchema.parse(MIDLINE_SPEC)
  if (scene.engine !== 'geometry2d') throw new Error('sai engine')
  expect(describeConstruction(scene.construction).slice(0, 8)).toEqual([
    'Lấy điểm A.',
    'Lấy điểm B.',
    'Lấy điểm C.',
    'Nối thành tam giác ABC.',
    'Lấy M là trung điểm của AB.',
    'Lấy N là trung điểm của AC.',
    'Nối đoạn thẳng MN.',
    'Đo độ dài MN.',
  ])
})

it('gọi tên đường theo các điểm dựng ra nó, không lộ id nội bộ', () => {
  const lines = describeConstruction([
    step('O', 'point', [], { locked: true }),
    step('c', 'circle', ['O'], { options: { radius: 3 } }),
    step('M', 'pointOn', ['c']),
    step('P', 'point'),
    step('day', 'line', ['O', 'P']),
    step('cao', 'perpendicular', ['day', 'M']),
    step('H', 'intersection', ['day', 'cao']),
    step('ss', 'parallel', ['day', 'M']),
    step('pg', 'angleBisector', ['P', 'O', 'M']),
    step('g', 'angle', ['P', 'O', 'M']),
    step('mh', 'distance', ['M', 'H']),
    step('om', 'distance', ['O', 'M']),
    step('t', 'ratio', ['mh', 'om'], { label: 'MH : OM' }),
  ])
  expect(lines).toEqual([
    'Lấy điểm cố định O.',
    'Vẽ đường tròn tâm O, bán kính 3.',
    'Lấy điểm M trên đường tròn tâm O.',
    'Lấy điểm P.',
    'Vẽ đường thẳng OP.',
    'Vẽ đường thẳng qua M, vuông góc với đường thẳng OP.',
    'Lấy H là giao điểm của đường thẳng OP và đường vuông góc qua M.',
    'Vẽ đường thẳng qua M, song song với đường thẳng OP.',
    'Vẽ tia phân giác của góc POM.',
    'Đo góc POM.',
    'Đo độ dài MH.',
    'Đo độ dài OM.',
    'Tính tỉ số MH : OM.',
  ])
})

it('bài mẫu hình học nào cũng kể được, không sót bước và không lộ undefined', () => {
  for (const spec of SAMPLE_SPECS) {
    const { scene } = ExperimentSpecSchema.parse(spec)
    if (scene.engine !== 'geometry2d') continue
    const lines = describeConstruction(scene.construction)
    expect(lines).toHaveLength(scene.construction.length)
    expect(lines.join(' ')).not.toMatch(/undefined|NaN/)
  }
})
