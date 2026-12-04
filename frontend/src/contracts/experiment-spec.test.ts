import { describe, expect, it } from 'vitest'
import { AnswerPayloadSchema } from './answer-payload.ts'
import { ExperimentSpecSchema } from './experiment-spec.ts'
import { LINEAR_FUNCTION_SPEC, SAMPLE_SPECS } from './fixtures.ts'

/** Sao chép sâu bài mẫu để mỗi test sửa một chỗ mà không ảnh hưởng test khác. */
function specWith(
  mutate: (draft: Record<string, unknown>) => void,
): Record<string, unknown> {
  const draft = structuredClone(LINEAR_FUNCTION_SPEC) as Record<string, unknown>
  mutate(draft)
  return draft
}

describe('ExperimentSpecSchema', () => {
  for (const spec of SAMPLE_SPECS) {
    it(`chấp nhận bài mẫu lớp ${spec.grade}: ${spec.title}`, () => {
      const result = ExperimentSpecSchema.safeParse(spec)
      expect(result.error?.issues ?? []).toEqual([])
      expect(result.success).toBe(true)
    })
  }

  // README quảng bá sản phẩm cho "Toán 6-9", nên thiếu một khối lớp là sai lệch
  // với điều đã cam kết. Trước đây test này chỉ đòi 7, 8, 9 và vì vậy lớp 6
  // trống suốt nhiều giai đoạn mà không ai phát hiện.
  it('có bài mẫu cho đủ cả bốn khối lớp 6, 7, 8, 9', () => {
    expect(new Set(SAMPLE_SPECS.map((spec) => spec.grade))).toEqual(
      new Set([6, 7, 8, 9]),
    )
  })

  it('mỗi khối lớp có ít nhất hai bài mẫu', () => {
    const theoLop = new Map<number, number>()
    for (const spec of SAMPLE_SPECS) {
      theoLop.set(spec.grade, (theoLop.get(spec.grade) ?? 0) + 1)
    }
    for (const lop of [6, 7, 8, 9]) {
      expect(theoLop.get(lop) ?? 0).toBeGreaterThanOrEqual(2)
    }
  })

  it('mọi bài mẫu đều giữ kín đáp án trong expectedAnswer của từng câu hỏi', () => {
    for (const spec of SAMPLE_SPECS) {
      // Đáp án phải nằm ở expectedAnswer để tầng Service của Backend lọc được
      // trước khi trả đề cho học sinh (ADR-0004 §2.2).
      expect(spec.steps.predict.question.expectedAnswer).toBeDefined()
      expect(spec.steps.conclude.explanation).toBeTruthy()
    }
  })

  it('điền giá trị mặc định cho các trường tuỳ chọn', () => {
    const minimal = {
      title: 'Thử nghiệm tối giản',
      grade: 6,
      scene: {
        engine: 'graph2d',
        viewport: { xMin: -5, xMax: 5, yMin: -5, yMax: 5 },
        functions: [{ id: 'f', expression: 'x' }],
      },
      steps: {
        predict: {
          prompt: 'Dự đoán đi?',
          question: {
            id: 'q1',
            type: 'multipleChoice',
            prompt: 'Chọn một ý',
            options: [
              { id: 'a', label: 'Ý A' },
              { id: 'b', label: 'Ý B' },
            ],
          },
        },
        experiment: { prompt: 'Kéo thử xem sao.' },
        observe: { prompt: 'Em thấy gì?' },
        conclude: {
          prompt: 'Kết luận nào?',
          question: { id: 'q4', type: 'text', prompt: 'Viết kết luận' },
        },
      },
    }

    const parsed = ExperimentSpecSchema.parse(minimal)

    expect(parsed.schemaVersion).toBe(1)
    expect(parsed.tags).toEqual([])
    expect(parsed.parameters).toEqual([])
    expect(parsed.steps.experiment.gate).toEqual({ type: 'none' })
    expect(parsed.scene).toMatchObject({ showGrid: true, showAxes: true })
  })

  it('từ chối engine chưa khai báo', () => {
    const result = ExperimentSpecSchema.safeParse(
      specWith((draft) => {
        ;(draft.scene as Record<string, unknown>).engine = 'quantum'
      }),
    )
    expect(result.success).toBe(false)
  })

  it('từ chối khoá tham số bị trùng', () => {
    const result = ExperimentSpecSchema.safeParse(
      specWith((draft) => {
        const parameters = draft.parameters as Record<string, unknown>[]
        parameters[1]!.key = 'a'
      }),
    )

    expect(result.success).toBe(false)
    expect(result.error?.issues.some((i) => /trùng/.test(i.message))).toBe(true)
  })

  it('từ chối cổng tham chiếu tham số không tồn tại', () => {
    const result = ExperimentSpecSchema.safeParse(
      specWith((draft) => {
        const steps = draft.steps as Record<string, Record<string, unknown>>
        steps.experiment!.gate = {
          type: 'parameterReachedRange',
          key: 'khongCo',
          min: 0,
          max: 1,
        }
      }),
    )

    expect(result.success).toBe(false)
    expect(
      result.error?.issues.some((i) => /không có trong danh sách/.test(i.message)),
    ).toBe(true)
  })

  it('từ chối viewport có xMax không lớn hơn xMin', () => {
    const result = ExperimentSpecSchema.safeParse(
      specWith((draft) => {
        const scene = draft.scene as Record<string, unknown>
        scene.viewport = { xMin: 5, xMax: 5, yMin: -5, yMax: 5 }
      }),
    )
    expect(result.success).toBe(false)
  })

  it('từ chối giá trị mặc định của thanh trượt nằm ngoài [min, max]', () => {
    const result = ExperimentSpecSchema.safeParse(
      specWith((draft) => {
        const parameters = draft.parameters as Record<string, unknown>[]
        parameters[0]!.defaultValue = 99
      }),
    )
    expect(result.success).toBe(false)
  })

  it('từ chối biểu thức chứa cú pháp lạ (phòng tuyến đầu chống chèn mã)', () => {
    const result = ExperimentSpecSchema.safeParse(
      specWith((draft) => {
        const scene = draft.scene as { functions: Record<string, unknown>[] }
        scene.functions[0]!.expression = 'fetch(`/api`)[0]'
      }),
    )
    expect(result.success).toBe(false)
  })

  it('bắt buộc có đủ cả bốn bước', () => {
    const result = ExperimentSpecSchema.safeParse(
      specWith((draft) => {
        const steps = draft.steps as Record<string, unknown>
        delete steps.conclude
      }),
    )
    expect(result.success).toBe(false)
  })

  it('giữ nguyên tính đa hình: scene probability cần seed và danh sách kết quả', () => {
    const parsed = ExperimentSpecSchema.parse(
      specWith((draft) => {
        draft.parameters = []
        const steps = draft.steps as Record<string, Record<string, unknown>>
        steps.experiment!.gate = { type: 'minInteractions', count: 3 }
        draft.scene = {
          engine: 'probability',
          trial: 'coin',
          outcomes: [
            { id: 'sap', label: 'Sấp' },
            { id: 'ngua', label: 'Ngửa' },
          ],
          seed: 20261203,
        }
      }),
    )

    expect(parsed.scene).toMatchObject({
      engine: 'probability',
      maxTrials: 1000,
      showTheoreticalProbability: true,
    })
  })
})

describe('AnswerPayloadSchema', () => {
  it('chấp nhận bài nộp đầy đủ bốn bước', () => {
    const payload = {
      predict: {
        questionId: 'predictSlope',
        value: { type: 'choice', optionId: 'down' },
      },
      experiment: {
        interactionCount: 14,
        parametersTouched: ['a', 'b'],
        parameterRanges: { a: { min: -4, max: 3.5 } },
        finalParameters: { a: -2, b: 1 },
        durationMs: 93_000,
      },
      conclude: {
        questionId: 'concludeSlope',
        value: { type: 'text', text: 'a quyết định độ dốc và chiều của đường thẳng.' },
      },
    }

    const parsed = AnswerPayloadSchema.parse(payload)

    expect(parsed.schemaVersion).toBe(1)
    expect(parsed.observe).toBeUndefined()
  })

  it('giữ nguyên văn chuỗi số học sinh gõ để server tự đọc', () => {
    const parsed = AnswerPayloadSchema.parse({
      predict: { questionId: 'q1', value: { type: 'numeric', raw: '3,5' } },
      experiment: {},
      conclude: { questionId: 'q4', value: { type: 'numeric', raw: '7/2' } },
    })

    expect(parsed.predict.value).toEqual({ type: 'numeric', raw: '3,5' })
    expect(parsed.experiment.interactionCount).toBe(0)
  })

  it('từ chối bài nộp thiếu bước dự đoán', () => {
    const result = AnswerPayloadSchema.safeParse({
      experiment: {},
      conclude: { questionId: 'q4', value: { type: 'text', text: 'xong' } },
    })
    expect(result.success).toBe(false)
  })
})
