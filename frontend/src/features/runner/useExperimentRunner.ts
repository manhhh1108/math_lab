import { useEffect, useMemo } from 'react'
import type { ExperimentSpec } from '../../contracts/index.ts'
import { ExperimentRunner } from '../../core/runner/ExperimentRunner.ts'

/**
 * Tạo một `ExperimentRunner` gắn với vòng đời của component.
 *
 * `dispose()` trong cleanup là bắt buộc: nó gỡ listener của mọi `Property` và
 * gọi `adapter.destroy()` để trả `JXG.Board` / WebGL context khi học sinh
 * chuyển bài (ADR-0002 §3).
 */
export function useExperimentRunner(spec: ExperimentSpec): ExperimentRunner {
  const runner = useMemo(() => new ExperimentRunner(spec), [spec])

  useEffect(() => () => runner.dispose(), [runner])

  return runner
}
