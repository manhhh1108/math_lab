/**
 * Bộ sinh số giả ngẫu nhiên Mulberry32 có hạt giống (ADR-0002 §2.4).
 *
 * `Math.random()` không tái lập được: học sinh tung 10.000 lần xúc xắc rồi tải
 * lại trang là mất sạch dữ liệu, giáo viên cũng không thể kiểm chứng kết quả
 * báo cáo. Mulberry32 chỉ cần lưu một số nguyên 32-bit (`seed`) trong
 * `ExperimentSpec` là phát lại được **chính xác từng lần tung**.
 *
 * Thuật toán (miền công cộng): mỗi bước cộng hằng số 0x6D2B79F5 vào trạng thái
 * rồi trộn bit bằng hai phép nhân 32-bit và các phép dịch/XOR, cho chu kỳ 2^32
 * và phân bố đều – thừa đạt yêu cầu mô phỏng xác suất ở cấp THCS.
 */
export class SeededRandom {
  readonly seed: number

  private state: number
  private calls = 0

  constructor(seed: number) {
    if (!Number.isFinite(seed)) {
      throw new Error('[SeededRandom] seed phải là một số hữu hạn.')
    }
    // Ép về số nguyên không dấu 32-bit để mọi nền tảng cho cùng một dãy.
    this.seed = seed >>> 0
    this.state = this.seed
  }

  /** Số lần đã rút, dùng để tua lại đúng vị trí khi phát lại thí nghiệm. */
  get callCount(): number {
    return this.calls
  }

  /** Số thực trong nửa khoảng [0, 1). */
  nextFloat(): number {
    this.calls++
    this.state = (this.state + 0x6d2b79f5) | 0
    let t = Math.imul(this.state ^ (this.state >>> 15), 1 | this.state)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4_294_967_296
  }

  /** Số nguyên trong đoạn đóng [minInclusive, maxInclusive]. */
  nextInt(minInclusive: number, maxInclusive: number): number {
    if (!Number.isInteger(minInclusive) || !Number.isInteger(maxInclusive)) {
      throw new Error('[SeededRandom] nextInt yêu cầu min và max là số nguyên.')
    }
    if (minInclusive > maxInclusive) {
      throw new Error(
        `[SeededRandom] min (${minInclusive}) không được lớn hơn max (${maxInclusive}).`,
      )
    }
    const span = maxInclusive - minInclusive + 1
    return minInclusive + Math.floor(this.nextFloat() * span)
  }

  /** `true` với xác suất `probability` (mặc định 0,5 – tung đồng xu cân đối). */
  nextBoolean(probability = 0.5): boolean {
    return this.nextFloat() < probability
  }

  /** Chọn ngẫu nhiên một phần tử của mảng. */
  pick<T>(items: readonly T[]): T {
    if (items.length === 0) {
      throw new Error('[SeededRandom] không thể chọn phần tử từ mảng rỗng.')
    }
    return items[this.nextInt(0, items.length - 1)]!
  }

  /** Trộn mảng theo Fisher–Yates, trả về **mảng mới** (không sửa đầu vào). */
  shuffle<T>(items: readonly T[]): T[] {
    const result = [...items]
    for (let i = result.length - 1; i > 0; i--) {
      const j = this.nextInt(0, i)
      ;[result[i], result[j]] = [result[j]!, result[i]!]
    }
    return result
  }

  /** Quay lại trạng thái ban đầu để phát lại y hệt dãy số đã sinh. */
  reset(): void {
    this.state = this.seed
    this.calls = 0
  }
}
