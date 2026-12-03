import * as z from 'zod'
import { IdentifierSchema, LabelSchema } from './common.ts'

/**
 * Tham số điều khiển của một thí nghiệm – chính là các thanh trượt / công tắc
 * mà học sinh kéo ở bước **Thử nghiệm**.
 *
 * Mỗi tham số ánh xạ 1–1 sang một `Property` trong lõi Model (ADR-0002 §2.1):
 * `key` là khoá truyền vào `adapter.update({ [key]: value })`.
 */

const BaseParameter = z.object({
  key: IdentifierSchema,
  label: LabelSchema,
  /** Mô tả ngắn hiện dưới dạng gợi ý khi học sinh chạm vào tham số. */
  hint: z.string().trim().max(300).optional(),
})

/** Thanh trượt số thực – dạng tham số phổ biến nhất (hệ số a, b của y = ax + b). */
export const NumberParameterSchema = BaseParameter.extend({
  kind: z.literal('number'),
  min: z.number(),
  max: z.number(),
  /** Bước nhảy; dùng số thập phân đẹp để tránh 0.30000000000000004 trên UI. */
  step: z.number().positive().default(0.1),
  defaultValue: z.number(),
  /** Đơn vị hiển thị cạnh giá trị (cm, độ, …). */
  unit: z.string().trim().max(16).optional(),
}).superRefine((parameter, ctx) => {
  if (parameter.min >= parameter.max) {
    ctx.addIssue({
      code: 'custom',
      path: ['max'],
      message: 'max phải lớn hơn min.',
    })
  }
  if (
    parameter.defaultValue < parameter.min ||
    parameter.defaultValue > parameter.max
  ) {
    ctx.addIssue({
      code: 'custom',
      path: ['defaultValue'],
      message: 'Giá trị mặc định phải nằm trong đoạn [min, max].',
    })
  }
})

/** Công tắc bật/tắt (hiện lưới, hiện vết, hiện hình khai triển…). */
export const BooleanParameterSchema = BaseParameter.extend({
  kind: z.literal('boolean'),
  defaultValue: z.boolean(),
})

/** Danh sách lựa chọn rời rạc (chọn loại khối, chọn loại biểu đồ…). */
export const ChoiceParameterSchema = BaseParameter.extend({
  kind: z.literal('choice'),
  options: z
    .array(z.object({ value: IdentifierSchema, label: LabelSchema }))
    .min(2)
    .max(12),
  defaultValue: IdentifierSchema,
}).superRefine((parameter, ctx) => {
  if (!parameter.options.some((o) => o.value === parameter.defaultValue)) {
    ctx.addIssue({
      code: 'custom',
      path: ['defaultValue'],
      message: 'Giá trị mặc định phải là một trong các lựa chọn đã khai báo.',
    })
  }
})

export const ParameterSchema = z.discriminatedUnion('kind', [
  NumberParameterSchema,
  BooleanParameterSchema,
  ChoiceParameterSchema,
])
export type Parameter = z.infer<typeof ParameterSchema>

/** Giá trị runtime tương ứng một tham số. */
export const ParameterValueSchema = z.union([
  z.number(),
  z.boolean(),
  z.string(),
])
export type ParameterValue = z.infer<typeof ParameterValueSchema>

/** Bản đồ `key → giá trị`, là đúng kiểu đối số của `adapter.update()`. */
export const ParameterValuesSchema = z.record(
  IdentifierSchema,
  ParameterValueSchema,
)
export type ParameterValues = z.infer<typeof ParameterValuesSchema>
