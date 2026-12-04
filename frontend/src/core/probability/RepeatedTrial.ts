import { SeededRandom } from '../random/SeededRandom.ts'

export interface Checkpoint {
  total: number
  counts: readonly number[]
}

/** Lặp lại một phép thử có các kết quả đồng khả năng (tung xu, gieo xúc xắc). */
export class RepeatedTrial {
  private readonly random: SeededRandom
  private tally: number[]
  private marks: Checkpoint[] = []
  private latest: number | null = null

  constructor(outcomeCount: number, seed: number) {
    this.random = new SeededRandom(seed)
    this.tally = Array<number>(outcomeCount).fill(0)
  }

  get counts(): readonly number[] {
    return [...this.tally]
  }

  get total(): number {
    return this.tally.reduce((sum, count) => sum + count, 0)
  }

  /** Vị trí của kết quả vừa ra. */
  get last(): number | null {
    return this.latest
  }

  /** Các mốc để vẽ đường tần số; mốc cuối luôn là hiện tại. */
  get history(): readonly Checkpoint[] {
    const { total } = this
    const current = { total, counts: this.counts }
    if (total === 0) return []
    return this.marks.at(-1)?.total === total ? this.marks : [...this.marks, current]
  }

  run(times: number): void {
    let { total } = this
    for (let i = 0; i < times; i++) {
      this.latest = this.random.nextInt(0, this.tally.length - 1)
      this.tally[this.latest]!++
      total++
      // Càng về sau tần số càng ít đổi, nên khoảng cách giữa các mốc tăng dần 3%.
      if (total >= (this.marks.at(-1)?.total ?? 0) * 1.03) {
        this.marks.push({ total, counts: this.counts })
      }
    }
  }

  /** Bắt đầu lượt mới. Không tua lại hạt giống, nếu không lượt nào cũng giống nhau. */
  clear(): void {
    this.tally = this.tally.map(() => 0)
    this.marks = []
    this.latest = null
  }
}
