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
  statistics: async () => {
    const { StatisticsAdapter } = await import('./statistics/StatisticsAdapter.ts')
    return new StatisticsAdapter()
  },
  probability: async () => {
    const { ProbabilityAdapter } = await import('./probability/ProbabilityAdapter.ts')
    return new ProbabilityAdapter()
  },
  algebra: async () => {
    const { AlgebraAdapter } = await import('./algebra/AlgebraAdapter.ts')
    return new AlgebraAdapter()
  },
}

/** Một adapter mới, sẵn sàng `mount()`. */
export function loadEngineAdapter(engine: Engine): Promise<EngineAdapter> {
  return ENGINE_LOADERS[engine]()
}
