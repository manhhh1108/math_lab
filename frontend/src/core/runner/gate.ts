import type { InteractionGate } from '../../contracts/index.ts'

/**
 * Chấm "cổng" sau bước **Thử nghiệm** (ADR-0002 §2.4).
 *
 * Mục tiêu sư phạm: ngăn học sinh bấm Tiếp cho xong mà chưa thực sự khám phá.
 * Hàm ở đây hoàn toàn thuần tuý để vừa chạy được trên trình duyệt (khoá nút
 * Tiếp theo), vừa chấm lại y hệt trên server lúc nộp bài.
 */

/** Dải giá trị mà một tham số số đã từng đi qua. */
export interface ObservedRange {
  min: number
  max: number
}

/** Dấu vết thao tác mà `ExperimentRunner` thu thập được ở bước Thử nghiệm. */
export interface GateTrace {
  interactionCount: number
  parametersTouched: ReadonlySet<string>
  parameterRanges: ReadonlyMap<string, ObservedRange>
}

export interface GateProgress {
  current: number
  required: number
}

export interface GateResult {
  open: boolean
  /** Câu nhắc hiển thị ngay dưới nút "Tiếp theo" khi cổng còn đóng. */
  message: string
  /** Tiến độ để vẽ thanh tiến trình (nếu cổng đếm được). */
  progress?: GateProgress
}

export function emptyGateTrace(): GateTrace {
  return {
    interactionCount: 0,
    parametersTouched: new Set(),
    parameterRanges: new Map(),
  }
}

const OPEN_MESSAGE = 'Em đã khám phá đủ, hãy sang bước Quan sát.'

export function evaluateInteractionGate(
  gate: InteractionGate,
  trace: GateTrace,
  /** Đổi khoá tham số thành tên hiển thị cho học sinh. */
  labelOf: (key: string) => string = (key) => key,
): GateResult {
  switch (gate.type) {
    case 'none':
      return { open: true, message: OPEN_MESSAGE }

    case 'minInteractions': {
      const progress = {
        current: trace.interactionCount,
        required: gate.count,
      }
      return progress.current >= progress.required
        ? { open: true, message: OPEN_MESSAGE, progress }
        : {
            open: false,
            message: `Hãy thao tác thêm: cần ít nhất ${gate.count} lần thử, em mới thực hiện ${progress.current} lần.`,
            progress,
          }
    }

    case 'parametersTouched': {
      const missing = gate.keys.filter((key) => !trace.parametersTouched.has(key))
      const progress = {
        current: gate.keys.length - missing.length,
        required: gate.keys.length,
      }
      return missing.length === 0
        ? { open: true, message: OPEN_MESSAGE, progress }
        : {
            open: false,
            message: `Em chưa thử thay đổi: ${missing.map(labelOf).join(', ')}.`,
            progress,
          }
    }

    case 'parameterReachedRange': {
      const observed = trace.parameterRanges.get(gate.key)
      // Thanh trượt đổi giá trị theo từng bước nhỏ liên tiếp, nên dải đã đi qua
      // có giao với [min, max] đồng nghĩa học sinh đã từng dừng trong khoảng đó.
      const reached =
        observed !== undefined &&
        observed.min <= gate.max &&
        observed.max >= gate.min

      return reached
        ? { open: true, message: OPEN_MESSAGE }
        : {
            open: false,
            message: `Hãy kéo "${labelOf(gate.key)}" tới ${
              gate.min === gate.max ? gate.min : `khoảng từ ${gate.min} đến ${gate.max}`
            } rồi quan sát.`,
          }
    }
  }
}
