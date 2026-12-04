import type { Engine, ParameterValues } from '../../contracts/index.ts'

/** Một số đo đang hiện trên hình, đã viết sẵn để cho học sinh đọc. */
export interface Measurement {
  label: string
  value: string
}

/** Những gì học sinh được làm với hình ở bước hiện tại. */
export interface AdapterAccess {
  canInteract: boolean
  /** Số đo phải ẩn khi chưa dự đoán, nếu không hình sẽ lộ luôn đáp án. */
  showResults: boolean
}

/**
 * Hợp đồng chung cho mọi bộ mô phỏng (ADR-0002 §2.3).
 *
 * Nhờ một giao diện duy nhất, `ExperimentRunner` điều khiển được cả đồ thị 2D,
 * hình học động, khối 3D, thống kê lẫn xác suất mà không cần biết bên dưới là
 * JSXGraph, Three.js hay canvas tự vẽ. Đây cũng là chỗ để **tải lười**: thư
 * viện nặng của `solid3d` chỉ được `import()` khi học sinh mở đúng loại bài đó.
 */
export interface EngineAdapter<TSpec = unknown, TSnapshot = unknown> {
  /** Gắn bộ mô phỏng vào DOM và dựng cảnh từ `spec`. */
  mount(container: HTMLElement, spec: TSpec): void
  /** Áp một tập giá trị tham số mới (thanh trượt, công tắc học sinh vừa đổi). */
  update(patch: ParameterValues): void
  /** Ảnh chụp trạng thái hiện tại – nguồn dữ liệu để chấm cổng và nộp bài. */
  getState(): TSnapshot
  /** Đưa cảnh về đúng trạng thái ban đầu ("Đặt lại thí nghiệm"). */
  reset(): void
  /**
   * Giải phóng tài nguyên: huỷ `JXG.Board`, trả WebGL context, gỡ listener.
   * **Bắt buộc** gọi trong `useEffect` cleanup khi học sinh chuyển bài.
   */
  destroy(): void
  /** Chỉ cần ở engine cho thao tác thẳng trên hình (kéo điểm), không qua thanh trượt. */
  setAccess?(access: AdapterAccess): void
  /** Đăng ký nhận báo mỗi khi học sinh làm xong **một** thao tác trên hình. */
  onInteraction?(listener: () => void): void
  /** Số đo của lần thử hiện tại, để ghi vào nhật ký thử nghiệm. */
  measure?(): Measurement[]
  /**
   * Chỉ hiện `count` bước dựng đầu tiên; `null` là hiện cả hình. Chỉ engine có
   * kịch bản dựng hình mới cài.
   */
  showSteps?(count: number | null): void
}

/** Hàm tải lười một adapter – đăng ký trong bảng ánh xạ theo `engine`. */
export type EngineAdapterLoader = () => Promise<EngineAdapter>

/** Bảng tra `engine → hàm tải adapter`. */
export type EngineAdapterRegistry = Record<Engine, EngineAdapterLoader>

/**
 * Adapter rỗng: giữ nguyên tham số nhận được và không vẽ gì cả.
 *
 * Dùng cho bài chưa có engine thật (GĐ1), cho test của `ExperimentRunner`, và
 * làm trạng thái tạm trong lúc `import()` adapter nặng đang tải dở.
 */
export class NullEngineAdapter implements EngineAdapter<unknown, ParameterValues> {
  private state: ParameterValues = {}

  mount(): void {
    // Không vẽ gì: chủ ý của adapter rỗng.
  }

  update(patch: ParameterValues): void {
    this.state = { ...this.state, ...patch }
  }

  getState(): ParameterValues {
    return { ...this.state }
  }

  reset(): void {
    this.state = {}
  }

  destroy(): void {
    this.state = {}
  }
}
