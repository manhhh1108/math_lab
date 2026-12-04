import type { Trial } from '../../contracts/index.ts'
import type { SubmissionResult } from './classroomApi.ts'

/**
 * Dấu hiệu về cách nghĩ của học sinh, để giáo viên biết nên hỏi thêm em nào.
 *
 * Cố ý **không** tính thành điểm: số lần thử nhiều hay ít không nói lên em hiểu bài
 * tới đâu, chỉ giáo viên trò chuyện với em mới biết.
 */
export function thinkingSigns(result: SubmissionResult): string[] {
  const signs: string[] = []
  const concluded = result.answers.find(({ step }) => step === 'conclude')?.correct
  if (result.predictionCorrect !== undefined && concluded !== undefined) {
    signs.push(compare(result.predictionCorrect, concluded))
  }
  if (result.experiment) {
    const { trials = [], interactionCount, durationMs } = result.experiment
    signs.push(describeTrials(trials))
    const minutes = Math.max(1, Math.round(durationMs / 60_000))
    signs.push(`Thao tác ${interactionCount} lần, làm bài trong ${minutes} phút.`)
  }
  return signs
}

function compare(predicted: boolean, concluded: boolean): string {
  if (predicted) {
    return concluded
      ? 'Đúng từ dự đoán tới kết luận.'
      : 'Dự đoán đúng nhưng kết luận chưa đúng, nên hỏi lại xem em có đoán may không.'
  }
  return concluded
    ? 'Đổi được suy nghĩ: dự đoán chưa đúng nhưng kết luận đúng.'
    : 'Vẫn chưa đúng sau khi thử nghiệm, nên xem lại bài cùng em.'
}

/** Muốn biết yếu tố nào gây ra thay đổi thì mỗi lần chỉ nên đổi một yếu tố. */
function describeTrials(trials: readonly Trial[]): string {
  if (trials.length === 0) return 'Không ghi lại lần thử nào.'
  const changes = trials
    .slice(1)
    .map(
      ({ inputs }, index) =>
        inputs.filter(({ value }, i) => value !== trials[index]!.inputs[i]?.value).length,
    )
    .filter((count) => count > 0)
  if (trials[0]!.inputs.length < 2 || changes.length === 0) {
    return `Ghi ${trials.length} lần thử để so sánh.`
  }
  const careful = changes.filter((count) => count === 1).length
  return `Ghi ${trials.length} lần thử; ${careful} trong ${changes.length} lần thay đổi chỉ đổi một yếu tố.`
}
