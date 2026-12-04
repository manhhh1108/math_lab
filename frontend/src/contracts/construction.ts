/**
 * Luật dựng hình của `geometry2d`: mỗi loại bước nhận đối tượng gì và sinh ra
 * đối tượng gì. Chỉ là dữ liệu – phần tính toán nằm ở `core/geometry`.
 */

export const CONSTRUCTION_TYPES = [
  'point',
  'pointOn',
  'segment',
  'line',
  'circle',
  'polygon',
  'midpoint',
  'perpendicular',
  'parallel',
  'angleBisector',
  'intersection',
  'distance',
  'angle',
  'area',
  'sum',
  'ratio',
] as const
export type ConstructionType = (typeof CONSTRUCTION_TYPES)[number]

type ValueKind = 'point' | 'line' | 'circle' | 'polygon' | 'measure'

interface Rule {
  output: ValueKind
  min: number
  max: number
  /** Loại được phép ở từng vị trí; vị trí thừa dùng lại phần tử cuối. */
  accepts: readonly (readonly ValueKind[])[]
}

const POINTS = [['point']] as const
const PATHS = [['line', 'circle']] as const
const LINE_AND_POINT = [['line'], ['point']] as const

const RULES: Record<ConstructionType, Rule> = {
  point: { output: 'point', min: 0, max: 0, accepts: [] },
  pointOn: { output: 'point', min: 1, max: 1, accepts: PATHS },
  segment: { output: 'line', min: 2, max: 2, accepts: POINTS },
  line: { output: 'line', min: 2, max: 2, accepts: POINTS },
  /** Tâm + `options.radius`, hoặc tâm + một điểm nằm trên đường tròn. */
  circle: { output: 'circle', min: 1, max: 2, accepts: POINTS },
  polygon: { output: 'polygon', min: 3, max: 8, accepts: POINTS },
  midpoint: { output: 'point', min: 2, max: 2, accepts: POINTS },
  perpendicular: { output: 'line', min: 2, max: 2, accepts: LINE_AND_POINT },
  parallel: { output: 'line', min: 2, max: 2, accepts: LINE_AND_POINT },
  /** Ba điểm, đỉnh góc ở giữa. */
  angleBisector: { output: 'line', min: 3, max: 3, accepts: POINTS },
  /** `options.index` (0 hoặc 1) chọn giao điểm khi có đường tròn. */
  intersection: { output: 'point', min: 2, max: 2, accepts: PATHS },
  distance: { output: 'measure', min: 2, max: 2, accepts: POINTS },
  angle: { output: 'measure', min: 3, max: 3, accepts: POINTS },
  area: { output: 'measure', min: 1, max: 1, accepts: [['polygon']] },
  sum: { output: 'measure', min: 2, max: 8, accepts: [['measure']] },
  /** Số đo thứ nhất chia cho số đo thứ hai. */
  ratio: { output: 'measure', min: 2, max: 2, accepts: [['measure']] },
}

interface StepLike {
  id: string
  type: ConstructionType
  inputs: readonly string[]
  options: Readonly<Record<string, unknown>>
}

export interface ConstructionIssue {
  /** Vị trí bước lỗi trong danh sách. */
  index: number
  message: string
}

/**
 * Kiểm tra cả kịch bản. Bắt buộc **dựng trước, dùng sau** nên kịch bản hợp lệ
 * không bao giờ có phụ thuộc vòng. Backend cài lại luật trùng id và luật thứ tự
 * trong `ExperimentSpecRules`.
 */
export function findConstructionIssues(steps: readonly StepLike[]): ConstructionIssue[] {
  const issues: ConstructionIssue[] = []
  const kinds = new Map<string, ValueKind>()

  steps.forEach((step, index) => {
    const message = kinds.has(step.id)
      ? `Đối tượng "${step.id}" bị trùng.`
      : (inputProblem(step, kinds) ?? optionProblem(step))
    if (message) issues.push({ index, message })
    if (!kinds.has(step.id)) kinds.set(step.id, RULES[step.type].output)
  })
  return issues
}

function inputProblem(
  step: StepLike,
  kinds: ReadonlyMap<string, ValueKind>,
): string | undefined {
  const rule = RULES[step.type]
  const name = `Bước "${step.id}" (${step.type})`

  const unknown = step.inputs.find((input) => !kinds.has(input))
  if (unknown !== undefined) {
    return `Bước "${step.id}" dùng đối tượng "${unknown}" chưa được dựng trước đó.`
  }
  if (step.inputs.length < rule.min || step.inputs.length > rule.max) {
    return `${name} nhận sai số lượng đối tượng: ${step.inputs.length}.`
  }
  const wrong = step.inputs.findIndex((input, position) => {
    const accepted = rule.accepts[Math.min(position, rule.accepts.length - 1)]
    return !accepted?.includes(kinds.get(input)!)
  })
  return wrong >= 0
    ? `${name} không dùng được "${step.inputs[wrong]}" ở vị trí ${wrong + 1}.`
    : undefined
}

function optionProblem({ id, type, inputs, options }: StepLike): string | undefined {
  const name = `Bước "${id}" (${type})`
  switch (type) {
    case 'point':
    case 'pointOn':
    case 'sum':
    case 'ratio':
      return Number.isFinite(options.x) && Number.isFinite(options.y)
        ? undefined
        : `${name} cần toạ độ x, y là số.`
    case 'circle':
      return inputs.length === 2 ||
        (Number.isFinite(options.radius) && Number(options.radius) > 0)
        ? undefined
        : `${name} cần bán kính dương hoặc một điểm trên đường tròn.`
    case 'intersection':
      return [undefined, 0, 1].includes(options.index as number | undefined)
        ? undefined
        : `${name} chỉ nhận index là 0 hoặc 1.`
    default:
      return undefined
  }
}
