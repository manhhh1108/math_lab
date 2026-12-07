/**
 * Bảng đáp án chung cho hai bộ đọc số: `core/grading/numeric.ts` (trình duyệt) và
 * `NumericAnswers.java` (chấm điểm trên máy chủ). `null` nghĩa là không phải số.
 */
export const NUMERIC_ANSWER_CASES: {
  raw: string
  /** Đơn vị của câu hỏi; học sinh gõ kèm đúng đơn vị này thì vẫn đọc được số. */
  unit?: string
  value: number | null
}[] = [
  { raw: '12', value: 12 },
  { raw: '+12', value: 12 },
  { raw: '-12', value: -12 },
  { raw: '−3', value: -3 },
  { raw: '3,5', value: 3.5 },
  { raw: '-0,25', value: -0.25 },
  { raw: '3.5', value: 3.5 },
  { raw: '0.125', value: 0.125 },
  { raw: ',5', value: 0.5 },
  { raw: '  3 , 5  ', value: 3.5 },
  { raw: '1.000', value: 1000 },
  { raw: '1.000.000', value: 1_000_000 },
  { raw: '1.234,5', value: 1234.5 },
  { raw: '1,234.5', value: 1234.5 },
  { raw: '7/2', value: 3.5 },
  { raw: '-7/2', value: -3.5 },
  { raw: '2,5/2', value: 1.25 },
  { raw: '1/0', value: null },
  { raw: '', value: null },
  { raw: '   ', value: null },
  { raw: 'ba phẩy năm', value: null },
  { raw: '3,5,6', value: null },
  { raw: '1.2.3', value: null },
  { raw: '7/2/3', value: null },
  { raw: '/2', value: null },
  { raw: '7/', value: null },
  { raw: '--3', value: null },
  { raw: '3e5', value: null },
  { raw: '3,', value: null },
  // Gõ kèm đúng đơn vị của câu hỏi: vẫn là số.
  { raw: '9 cm', unit: 'cm', value: 9 },
  { raw: '9cm', unit: 'cm', value: 9 },
  { raw: '9 CM', unit: 'cm', value: 9 },
  { raw: '9', unit: 'cm', value: 9 },
  { raw: '52,5 cm2', unit: 'cm²', value: 52.5 },
  { raw: '52,5cm²', unit: 'cm²', value: 52.5 },
  { raw: '52,5 cm^2', unit: 'cm²', value: 52.5 },
  { raw: '1,5 m3', unit: 'm³', value: 1.5 },
  { raw: '7/2 m', unit: 'm', value: 3.5 },
  { raw: '60°', unit: '°', value: 60 },
  { raw: '60 độ', unit: '°', value: 60 },
  { raw: '50%', unit: '%', value: 50 },
  { raw: '8 lần', unit: 'lần', value: 8 },
  // Bộ gõ trên một số máy tách dấu thành ký tự riêng ("â" + dấu huyền rời).
  { raw: '8 lần', unit: 'lần', value: 8 },
  { raw: '-3 kg', unit: 'kg', value: -3 },
  // Sai đơn vị hoặc chỉ có đơn vị: không đoán hộ học sinh.
  { raw: '9 m', unit: 'cm', value: null },
  { raw: '9 cm', unit: 'm', value: null },
  { raw: '9 cm', value: null },
  { raw: 'cm', unit: 'cm', value: null },
  { raw: '9 cm cm', unit: 'cm', value: null },
]
