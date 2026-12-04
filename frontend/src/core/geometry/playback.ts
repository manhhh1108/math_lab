import type { ConstructionStep } from '../../contracts/index.ts'

const POLYGON_NAMES: Record<number, string> = { 3: 'tam giác', 4: 'tứ giác' }

/**
 * Kể lại từng bước dựng hình bằng lời, theo đúng thứ tự trong kịch bản.
 *
 * Kịch bản bắt buộc "dựng trước, dùng sau" nên đọc từ trên xuống là đủ: tới bước
 * nào thì mọi đối tượng nó cần đều đã có tên.
 */
export function describeConstruction(steps: readonly ConstructionStep[]): string[] {
  const byId = new Map(steps.map((step) => [step.id, step]))
  const name = (id: string) => byId.get(id)?.label ?? id
  const names = (ids: readonly string[]) => ids.map(name).join('')

  /** Tên một đường khi được nhắc lại ở bước sau. */
  const path = (id: string): string => {
    const { type, inputs } = byId.get(id)!
    switch (type) {
      case 'segment':
        return `đoạn thẳng ${names(inputs)}`
      case 'circle':
        return `đường tròn tâm ${name(inputs[0]!)}`
      case 'perpendicular':
        return `đường vuông góc qua ${name(inputs[1]!)}`
      case 'parallel':
        return `đường song song qua ${name(inputs[1]!)}`
      case 'angleBisector':
        return `tia phân giác của góc ${names(inputs)}`
      default:
        return `đường thẳng ${names(inputs)}`
    }
  }

  const describe = ({ id, type, inputs, options, label, locked }: ConstructionStep): string => {
    switch (type) {
      case 'point':
        return `Lấy điểm ${locked ? 'cố định ' : ''}${name(id)}`
      case 'pointOn':
        return `Lấy điểm ${name(id)} trên ${path(inputs[0]!)}`
      case 'midpoint':
        return `Lấy ${name(id)} là trung điểm của ${names(inputs)}`
      case 'intersection':
        return `Lấy ${name(id)} là giao điểm của ${path(inputs[0]!)} và ${path(inputs[1]!)}`
      case 'segment':
        return `Nối đoạn thẳng ${names(inputs)}`
      case 'line':
        return `Vẽ đường thẳng ${names(inputs)}`
      case 'circle':
        return inputs.length === 2
          ? `Vẽ đường tròn tâm ${name(inputs[0]!)}, đi qua ${name(inputs[1]!)}`
          : `Vẽ đường tròn tâm ${name(inputs[0]!)}, bán kính ${String(options.radius).replace('.', ',')}`
      case 'polygon':
        return `Nối thành ${POLYGON_NAMES[inputs.length] ?? 'đa giác'} ${names(inputs)}`
      case 'perpendicular':
        return `Vẽ đường thẳng qua ${name(inputs[1]!)}, vuông góc với ${path(inputs[0]!)}`
      case 'parallel':
        return `Vẽ đường thẳng qua ${name(inputs[1]!)}, song song với ${path(inputs[0]!)}`
      case 'angleBisector':
        return `Vẽ tia phân giác của góc ${names(inputs)}`
      case 'distance':
        return `Đo độ dài ${names(inputs)}`
      case 'angle':
        return `Đo góc ${names(inputs)}`
      case 'area':
        return `Đo diện tích ${names(byId.get(inputs[0]!)!.inputs)}`
      case 'sum':
        return label ? `Tính ${label.charAt(0).toLowerCase()}${label.slice(1)}` : 'Cộng các số đo'
      case 'ratio':
        return `Tính tỉ số ${label ?? inputs.map(name).join(' : ')}`
    }
  }

  return steps.map((step) => `${describe(step)}.`)
}
