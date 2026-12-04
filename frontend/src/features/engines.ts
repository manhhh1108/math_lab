import type { Engine } from '../contracts/index.ts'
import type {
  EngineAdapter,
  EngineAdapterRegistry,
} from '../core/engine/EngineAdapter.ts'

/**
 * Bảng tra bộ mô phỏng theo `engine`, **tải lười** (ADR-0002 §2.3).
 *
 * <p>`import()` động là điểm mấu chốt cho mục tiêu "chạy được trên máy phòng
 * tin học cấu hình yếu": học sinh mở một bài đồ thị hàm số thì trình duyệt chỉ
 * tải JSXGraph và math.js; `three`/WebGL của bài hình không gian nằm
 * trong gói riêng, không hề được tải về.
 */
export const ENGINE_LOADERS: EngineAdapterRegistry = {
  graph2d: async () => {
    const { Graph2DAdapter } = await import('./graph2d/Graph2DAdapter.ts')
    return new Graph2DAdapter()
  },
  geometry2d: async () => {
    const { Geometry2DAdapter } = await import('./geometry2d/Geometry2DAdapter.ts')
    return new Geometry2DAdapter()
  },
  solid3d: async () => {
    const { Solid3DAdapter } = await import('./solid3d/Solid3DAdapter.ts')
    return new Solid3DAdapter()
  },
  // statistics & probability (GĐ5) bổ sung sau.
}

export class UnsupportedEngineError extends Error {
  readonly engine: Engine

  constructor(engine: Engine) {
    super(`Bộ mô phỏng "${engine}" chưa được hỗ trợ ở phiên bản này.`)
    this.name = 'UnsupportedEngineError'
    this.engine = engine
  }
}

/**
 * @param engine engine khai báo trong `spec.scene`
 * @returns một adapter mới, sẵn sàng `mount()`
 * @throws UnsupportedEngineError nếu engine chưa có cài đặt
 */
export async function loadEngineAdapter(engine: Engine): Promise<EngineAdapter> {
  const loader = ENGINE_LOADERS[engine]
  if (!loader) {
    throw new UnsupportedEngineError(engine)
  }
  return loader()
}

/**
 * @param engine engine cần kiểm tra
 * @returns đã có cài đặt hay chưa — dùng để báo trước cho giáo viên khi soạn bài
 */
export function isEngineSupported(engine: Engine): boolean {
  return ENGINE_LOADERS[engine] !== undefined
}
