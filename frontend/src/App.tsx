import { ExperimentSpecSchema, LINEAR_FUNCTION_SPEC } from './contracts/index.ts'
import { ExperimentRunnerView } from './features/runner/ExperimentRunnerView.tsx'

/**
 * GĐ1 – màn hình demo chạy một bài thí nghiệm mẫu qua `ExperimentRunner`.
 * Từ GĐ2, bài sẽ được tải từ API `/api/experiments/{id}` thay cho hằng số này.
 */
const DEMO_SPEC = ExperimentSpecSchema.parse(LINEAR_FUNCTION_SPEC)

export default function App() {
  return (
    <main className="min-h-svh bg-white text-slate-900 dark:bg-slate-900 dark:text-slate-100">
      <ExperimentRunnerView spec={DEMO_SPEC} />
    </main>
  )
}
