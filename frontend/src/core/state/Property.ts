import { enqueueFlush, type Flushable, isBatching } from './batch.ts'

/** Hàm nhận thông báo khi giá trị đổi. */
export type PropertyListener<T> = (value: T, previousValue: T) => void

/** Gọi để huỷ đăng ký listener. */
export type Unsubscribe = () => void

export interface SubscribeOptions {
  /**
   * Gọi listener ngay lúc đăng ký với giá trị hiện tại (previousValue cũng là
   * giá trị hiện tại). Rất tiện cho lớp vẽ: đăng ký xong là vẽ luôn lần đầu.
   */
  immediate?: boolean
}

export interface PropertyOptions<T> {
  /** So sánh để quyết định "có thay đổi hay không". Mặc định `Object.is`. */
  equals?: (a: T, b: T) => boolean
  /** Tên gợi nhớ, phục vụ gỡ lỗi và thông báo lỗi. */
  name?: string
}

/** Góc nhìn chỉ đọc – dùng cho chữ ký hàm không được phép ghi đè giá trị. */
export interface ReadOnlyProperty<T> {
  readonly value: T
  readonly initialValue: T
  subscribe(
    listener: PropertyListener<T>,
    options?: SubscribeOptions,
  ): Unsubscribe
}

/**
 * Ô giá trị phản ứng – lõi Model của kiến trúc Model–View (ADR-0002 §2.1).
 *
 * Viết bằng TypeScript thuần, không phụ thuộc React: lớp vẽ nặng (JSXGraph,
 * Three.js) đăng ký trực tiếp qua {@link subscribe} để cập nhật ở 60fps ngoài
 * chu kỳ render của React, còn giao diện React đọc qua hook `useProperty`.
 */
export class Property<T> implements ReadOnlyProperty<T>, Flushable {
  /**
   * Xử lý lỗi do listener ném ra. Mặc định ghi log để một lớp vẽ hỏng không
   * làm chết cả dây chuyền thông báo; test có thể gán tạm để quan sát.
   */
  static onListenerError:
    | ((error: unknown, propertyName: string) => void)
    | undefined

  /** Giá trị chuẩn ban đầu, phục vụ nút "Đặt lại thí nghiệm". */
  readonly initialValue: T

  readonly name: string

  protected currentValue: T

  private readonly listeners = new Set<PropertyListener<T>>()
  private readonly equals: (a: T, b: T) => boolean

  /** Giá trị tại thời điểm Property được xếp hàng trong batch hiện tại. */
  private pendingPreviousValue: T | undefined
  private hasPendingNotification = false

  constructor(initialValue: T, options: PropertyOptions<T> = {}) {
    this.initialValue = initialValue
    this.currentValue = initialValue
    this.equals = options.equals ?? Object.is
    this.name = options.name ?? 'property'
  }

  get value(): T {
    return this.currentValue
  }

  set value(next: T) {
    this.setInternal(next)
  }

  /** Dạng hàm của `property.value = x`, tiện khi truyền làm callback. */
  set(next: T): void {
    this.setInternal(next)
  }

  /** Đưa về giá trị chuẩn ban đầu (nút "Đặt lại thí nghiệm"). */
  reset(): void {
    this.setInternal(this.initialValue)
  }

  subscribe(
    listener: PropertyListener<T>,
    options: SubscribeOptions = {},
  ): Unsubscribe {
    this.listeners.add(listener)
    if (options.immediate) {
      this.invokeListener(listener, this.currentValue, this.currentValue)
    }
    return () => {
      this.listeners.delete(listener)
    }
  }

  get listenerCount(): number {
    return this.listeners.size
  }

  /** Gỡ toàn bộ listener – gọi trong `useEffect` cleanup khi chuyển bài. */
  dispose(): void {
    this.listeners.clear()
  }

  /** @internal Chỉ dành cho `batch()`. */
  flushPendingNotification(): void {
    if (!this.hasPendingNotification) return

    const previous = this.pendingPreviousValue as T
    this.hasPendingNotification = false
    this.pendingPreviousValue = undefined

    // Giá trị có thể đã quay về đúng chỗ cũ sau nhiều lần ghi trong batch.
    if (this.equals(previous, this.currentValue)) return

    this.notify(this.currentValue, previous)
  }

  protected setInternal(next: T): void {
    const previous = this.currentValue
    if (this.equals(previous, next)) return

    this.currentValue = next

    if (isBatching()) {
      if (!this.hasPendingNotification) {
        this.hasPendingNotification = true
        this.pendingPreviousValue = previous
      }
      enqueueFlush(this)
      return
    }

    this.notify(next, previous)
  }

  private notify(value: T, previousValue: T): void {
    // Sao chép để listener tự huỷ đăng ký giữa chừng không làm hỏng vòng lặp.
    for (const listener of [...this.listeners]) {
      this.invokeListener(listener, value, previousValue)
    }
  }

  private invokeListener(
    listener: PropertyListener<T>,
    value: T,
    previousValue: T,
  ): void {
    try {
      listener(value, previousValue)
    } catch (error) {
      const handler = Property.onListenerError
      if (handler) {
        handler(error, this.name)
      } else {
        console.error(`[Property:${this.name}] listener ném lỗi:`, error)
      }
    }
  }
}
