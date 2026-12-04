import { describe, expect, it } from 'vitest'
import { ENGINES } from '../../contracts/index.ts'
import { blankSpec, findProblems, withEngine } from './draft.ts'

describe('blankSpec', () => {
  for (const engine of ENGINES) {
    it(`bài trắng của ${engine} hợp lệ ngay, không bắt giáo viên sửa lỗi trước`, () => {
      const spec = blankSpec(engine)

      expect(findProblems(spec)).toEqual([])
      expect(spec.scene.engine).toBe(engine)
    })
  }

  it('có đủ bài trắng cho mọi engine đã khai báo', () => {
    // Thêm engine mới mà quên bài trắng thì trình soạn bài sẽ sập khi chọn nó.
    expect(ENGINES.map((engine) => blankSpec(engine).scene.engine)).toEqual([...ENGINES])
  })

  it('bài trắng đã có sẵn cả bốn bước và một cổng', () => {
    const spec = blankSpec('graph2d')

    expect(Object.keys(spec.steps)).toEqual(['predict', 'experiment', 'observe', 'conclude'])
    expect(spec.steps.experiment.gate.type).not.toBe('none')
  })

  it('mỗi lần gọi cho một đối tượng riêng, sửa bài này không ảnh hưởng bài kia', () => {
    const first = blankSpec('graph2d')
    const second = blankSpec('graph2d')

    first.title = 'Đã đổi'
    expect(second.title).not.toBe('Đã đổi')
  })
})

describe('withEngine', () => {
  it('giữ lại phần chữ giáo viên đã gõ', () => {
    const draft: ReturnType<typeof blankSpec> = {
      ...blankSpec('graph2d'),
      title: 'Tiêu đề đã soạn kỹ',
      grade: 9,
    }

    const moved = withEngine(draft, 'probability')

    expect(moved.title).toBe('Tiêu đề đã soạn kỹ')
    expect(moved.grade).toBe(9)
    expect(moved.steps.predict.prompt).toBe(draft.steps.predict.prompt)
  })

  it('thay cảnh và tham số vì chúng gắn chặt với engine', () => {
    const moved = withEngine(blankSpec('graph2d'), 'probability')

    expect(moved.scene.engine).toBe('probability')
    expect(moved.parameters).toEqual([])
  })

  it('đổi engine xong vẫn là bài hợp lệ', () => {
    let draft = blankSpec('graph2d')
    for (const engine of ENGINES) {
      draft = withEngine(draft, engine)
      expect(findProblems(draft)).toEqual([])
    }
  })

  it('không đụng gì khi chọn lại đúng engine đang dùng', () => {
    const draft = blankSpec('solid3d')

    expect(withEngine(draft, 'solid3d')).toBe(draft)
  })

  it('thay luôn cổng, vì cổng cũ có thể nhắc tới tham số vừa bị xoá', () => {
    const draft: ReturnType<typeof blankSpec> = {
      ...blankSpec('graph2d'),
      steps: {
        ...blankSpec('graph2d').steps,
        experiment: {
          prompt: 'Kéo thử đi.',
          gate: { type: 'parametersTouched', keys: ['a'] },
        },
      },
    }

    // Engine probability không có tham số `a`; giữ nguyên cổng là tạo ra một
    // cổng không bao giờ mở, học sinh kẹt vĩnh viễn.
    const moved = withEngine(draft, 'probability')
    expect(findProblems(moved)).toEqual([])
  })
})

describe('findProblems', () => {
  it('chỉ đúng trường bị sai để hiện cạnh ô nhập', () => {
    const broken = { ...blankSpec('graph2d'), title: '' }

    const problems = findProblems(broken)

    expect(problems).not.toEqual([])
    expect(problems.some((problem) => problem.field.includes('title'))).toBe(true)
  })

  it('bắt được cổng nhắc tới tham số không tồn tại', () => {
    const draft = blankSpec('graph2d')
    const broken = {
      ...draft,
      steps: {
        ...draft.steps,
        experiment: { ...draft.steps.experiment, gate: { type: 'parametersTouched', keys: ['khongCo'] } },
      },
    }

    expect(findProblems(broken).some((p) => /không có trong danh sách/.test(p.message))).toBe(true)
  })

  it('dữ liệu không phải bài thì báo lỗi chứ không ném', () => {
    expect(() => findProblems(null)).not.toThrow()
    expect(findProblems(null)).not.toEqual([])
  })
})
