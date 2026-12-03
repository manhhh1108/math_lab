import { dequeueFlush, enqueueFlush, isBatching } from './batch.ts'
import { Property, type ReadOnlyProperty, type Unsubscribe } from './Property.ts'

/** Danh sách phụ thuộc bất kỳ, giữ nguyên kiểu của từng phần tử. */
type Dependencies = readonly ReadOnlyProperty<unknown>[]

/** Trích kiểu giá trị của từng phụ thuộc thành một tuple tham số. */
type DependencyValues<D extends Dependencies> = {
  [K in keyof D]: D[K] extends ReadOnlyProperty<infer V> ? V : never
}

export interface DerivedPropertyOptions<T> {
  name?: string
  equals?: (a: T, b: T) => boolean
}

/**
 * Giá trị suy ra từ các `Property` khác – tương đương `DerivedProperty` của
 * PhET `axon` (ADR-0002 §2.1).
 *
 * Khi một phụ thuộc đổi, Property này **chỉ đánh dấu bẩn rồi xếp hàng** chứ
 * không tính lại ngay. Nhờ vậy trong đồ thị hình thoi A → M, A → N,
 * M ∧ N → MN, nút MN chỉ nằm trong hàng đợi một lần và hàm suy diễn chạy đúng
 * một lần cho mỗi thao tác của học sinh (ý tưởng `AlgorithmSet` của GeoGebra).
 */
export class DerivedProperty<D extends Dependencies, T> extends Property<T> {
  private readonly dependencies: D
  private readonly derive: (...values: DependencyValues<D>) => T
  private readonly unsubscribers: Unsubscribe[] = []
  private dirty = false
  private disposed = false

  constructor(
    // `readonly [...D]` ép TypeScript suy luận D thành tuple thay vì mảng đồng
    // nhất, nhờ đó hàm `derive` nhận đúng kiểu riêng của từng phụ thuộc.
    dependencies: readonly [...D],
    derive: (...values: DependencyValues<D>) => T,
    options: DerivedPropertyOptions<T> = {},
  ) {
    const readAll = () =>
      dependencies.map((d) => d.value) as DependencyValues<D>

    super(derive(...readAll()), options)

    this.dependencies = dependencies as unknown as D
    this.derive = derive

    for (const dependency of dependencies) {
      this.unsubscribers.push(dependency.subscribe(() => this.markDirty()))
    }
  }

  override get value(): T {
    // Đọc trước khi hàng đợi kịp xả (hoặc khi ở ngoài batch) vẫn phải đúng.
    if (this.dirty) {
      this.recompute()
    }
    return this.currentValue
  }

  override set value(_next: T) {
    throw new Error(this.readOnlyMessage('thay đổi các phụ thuộc của nó'))
  }

  override set(_next: T): void {
    throw new Error(this.readOnlyMessage('thay đổi các phụ thuộc của nó'))
  }

  override reset(): void {
    throw new Error(this.readOnlyMessage('gọi reset() trên các phụ thuộc'))
  }

  override flushPendingNotification(): void {
    if (this.dirty) {
      this.recompute()
    }
    super.flushPendingNotification()
  }

  /** Ngắt theo dõi phụ thuộc – gọi trong `useEffect` cleanup khi chuyển bài. */
  override dispose(): void {
    if (this.disposed) return
    this.disposed = true
    this.dirty = false
    for (const unsubscribe of this.unsubscribers) {
      unsubscribe()
    }
    this.unsubscribers.length = 0
    dequeueFlush(this)
    super.dispose()
  }

  private markDirty(): void {
    if (this.disposed) return
    this.dirty = true

    if (isBatching()) {
      enqueueFlush(this)
      return
    }
    this.recompute()
  }

  private recompute(): void {
    this.dirty = false
    const values = this.dependencies.map((d) => d.value) as DependencyValues<D>
    this.setInternal(this.derive(...values))
  }

  private readOnlyMessage(suggestion: string): string {
    return `[DerivedProperty:${this.name}] là Property chỉ đọc, hãy ${suggestion}.`
  }
}
