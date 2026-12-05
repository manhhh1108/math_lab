/**
 * Sinh JSON Schema trong `/contracts` từ định nghĩa Zod (ADR-0001 §2.2).
 *
 * Chiều chuẩn hoá: **Zod (frontend) → /contracts → Backend validator**. Backend
 * Spring Boot đọc đúng các file này bằng `com.networknt:json-schema-validator`
 * để chặn mọi `ExperimentSpec` sai cấu trúc trước khi ghi vào cột `JSONB`.
 *
 * Dùng:
 *   npm run contracts:build   # ghi đè file trong /contracts
 *   npm run contracts:check   # chỉ kiểm tra đồng bộ, dùng cho GitHub Actions CI
 */
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import * as z from 'zod'
import { AnswerPayloadSchema } from '../src/contracts/answer-payload.ts'
import { SCHEMA_VERSION } from '../src/contracts/common.ts'
import { ExperimentSpecSchema } from '../src/contracts/experiment-spec.ts'
import {
  DIRECT_PROPORTION_SPEC,
  LINEAR_FUNCTION_SPEC,
  LINEAR_SYSTEM_SPEC,
  QUADRATIC_FUNCTION_SPEC,
} from '../src/contracts/fixtures.ts'
import { INSCRIBED_ANGLE_SPEC, SINE_RATIO_SPEC } from '../src/contracts/fixtures-geometry.ts'
import {
  BALANCE_SPEC,
  PYTHAGORAS_SPEC,
  SQUARE_OF_SUM_SPEC,
} from '../src/contracts/fixtures-algebra.ts'
import {
  COIN_SPEC,
  DICE_SPEC,
  MISLEADING_CHART_SPEC,
} from '../src/contracts/fixtures-data.ts'
import {
  MIDLINE_SPEC,
  PARALLELOGRAM_AREA_SPEC,
  SAME_PERIMETER_SPEC,
  TRIANGLE_ANGLE_SUM_SPEC,
} from '../src/contracts/fixtures-geometry.ts'
import { NUMERIC_ANSWER_CASES } from '../src/contracts/fixtures-numeric.ts'
import {
  CONE_NET_SPEC,
  CUBE_SCALING_SPEC,
  CUBOID_NET_SPEC,
  CYLINDER_NET_SPEC,
  PRISM_NET_SPEC,
  PYRAMID_VOLUME_SPEC,
  SPHERE_AREA_SPEC,
} from '../src/contracts/fixtures-solid.ts'

const CONTRACTS_DIR = join(
  dirname(fileURLToPath(import.meta.url)),
  '..',
  '..',
  'contracts',
)

const BASE_URI = 'https://mathlab.vn/contracts'

interface ContractTarget {
  fileName: string
  schema: z.ZodType
  title: string
  description: string
}

const TARGETS: ContractTarget[] = [
  {
    fileName: 'experiment-spec.schema.json',
    schema: ExperimentSpecSchema,
    title: 'ExperimentSpec',
    description:
      'Mô tả khai báo một bài thí nghiệm toán học của MathLab VN. Backend lưu nguyên văn vào cột spec JSONB của bảng experiment_versions.',
  },
  {
    fileName: 'answer-payload.schema.json',
    schema: AnswerPayloadSchema,
    title: 'AnswerPayload',
    description:
      'Bài làm học sinh gửi lên khi nộp, gồm dự đoán gốc, dấu vết thao tác ở bước thử nghiệm và các câu trả lời.',
  },
]

function render(target: ContractTarget): string {
  const jsonSchema = z.toJSONSchema(target.schema, {
    target: 'draft-2020-12',
    // `spec` được kiểm tra sau khi Zod đã điền giá trị mặc định, nên schema
    // xuất ra phải mô tả dạng *output*: các trường có default là bắt buộc.
    io: 'output',
    // Ràng buộc liên trường (superRefine) không biểu diễn được bằng JSON
    // Schema; chúng được cài lại trong tầng Service của Backend.
    unrepresentable: 'any',
  })

  const document = {
    $id: `${BASE_URI}/${target.fileName}`,
    title: target.title,
    description: `${target.description} (schemaVersion ${SCHEMA_VERSION})`,
    ...jsonSchema,
  }

  return `${JSON.stringify(document, null, 2)}\n`
}

/**
 * Bài mẫu đã qua `parse()` (đã điền đủ giá trị mặc định) được xuất ra
 * `/contracts/examples`. Test của Backend nạp đúng file này, nên nếu hợp đồng
 * hai bên lệch nhau thì test Java gãy ngay — chứ không chờ tới lúc chạy thật.
 */
const EXAMPLES: { fileName: string; value: unknown }[] = [
  {
    fileName: 'same-perimeter-spec.json',
    value: ExperimentSpecSchema.parse(SAME_PERIMETER_SPEC),
  },
  {
    fileName: 'parallelogram-area-spec.json',
    value: ExperimentSpecSchema.parse(PARALLELOGRAM_AREA_SPEC),
  },
  {
    fileName: 'cuboid-net-spec.json',
    value: ExperimentSpecSchema.parse(CUBOID_NET_SPEC),
  },
  {
    fileName: 'coin-spec.json',
    value: ExperimentSpecSchema.parse(COIN_SPEC),
  },
  {
    fileName: 'direct-proportion-spec.json',
    value: ExperimentSpecSchema.parse(DIRECT_PROPORTION_SPEC),
  },
  {
    fileName: 'linear-function-spec.json',
    value: ExperimentSpecSchema.parse(LINEAR_FUNCTION_SPEC),
  },
  {
    fileName: 'quadratic-function-spec.json',
    value: ExperimentSpecSchema.parse(QUADRATIC_FUNCTION_SPEC),
  },
  {
    fileName: 'triangle-angle-sum-spec.json',
    value: ExperimentSpecSchema.parse(TRIANGLE_ANGLE_SUM_SPEC),
  },
  {
    fileName: 'midline-spec.json',
    value: ExperimentSpecSchema.parse(MIDLINE_SPEC),
  },
  {
    fileName: 'cube-scaling-spec.json',
    value: ExperimentSpecSchema.parse(CUBE_SCALING_SPEC),
  },
  {
    fileName: 'cylinder-net-spec.json',
    value: ExperimentSpecSchema.parse(CYLINDER_NET_SPEC),
  },
  {
    fileName: 'square-of-sum-spec.json',
    value: ExperimentSpecSchema.parse(SQUARE_OF_SUM_SPEC),
  },
  {
    fileName: 'pythagoras-spec.json',
    value: ExperimentSpecSchema.parse(PYTHAGORAS_SPEC),
  },
  {
    fileName: 'balance-spec.json',
    value: ExperimentSpecSchema.parse(BALANCE_SPEC),
  },
  {
    fileName: 'dice-spec.json',
    value: ExperimentSpecSchema.parse(DICE_SPEC),
  },
  {
    fileName: 'misleading-chart-spec.json',
    value: ExperimentSpecSchema.parse(MISLEADING_CHART_SPEC),
  },
  {
    fileName: 'linear-system-spec.json',
    value: ExperimentSpecSchema.parse(LINEAR_SYSTEM_SPEC),
  },
  {
    fileName: 'inscribed-angle-spec.json',
    value: ExperimentSpecSchema.parse(INSCRIBED_ANGLE_SPEC),
  },
  {
    fileName: 'sine-ratio-spec.json',
    value: ExperimentSpecSchema.parse(SINE_RATIO_SPEC),
  },
  {
    fileName: 'prism-net-spec.json',
    value: ExperimentSpecSchema.parse(PRISM_NET_SPEC),
  },
  {
    fileName: 'pyramid-volume-spec.json',
    value: ExperimentSpecSchema.parse(PYRAMID_VOLUME_SPEC),
  },
  {
    fileName: 'cone-net-spec.json',
    value: ExperimentSpecSchema.parse(CONE_NET_SPEC),
  },
  {
    fileName: 'sphere-area-spec.json',
    value: ExperimentSpecSchema.parse(SPHERE_AREA_SPEC),
  },
  // Bộ đọc số viết hai lần (TypeScript và Java) nên phải chung một bảng đáp án.
  { fileName: 'numeric-answers.json', value: NUMERIC_ANSWER_CASES },
]

async function main(): Promise<void> {
  const checkOnly = process.argv.includes('--check')
  await mkdir(join(CONTRACTS_DIR, 'examples'), { recursive: true })

  const drifted: string[] = []

  const outputs: { path: string; label: string; content: string }[] = [
    ...TARGETS.map((target) => ({
      path: join(CONTRACTS_DIR, target.fileName),
      label: target.fileName,
      content: render(target),
    })),
    ...EXAMPLES.map((example) => ({
      path: join(CONTRACTS_DIR, 'examples', example.fileName),
      label: `examples/${example.fileName}`,
      content: `${JSON.stringify(example.value, null, 2)}\n`,
    })),
  ]

  for (const output of outputs) {
    if (checkOnly) {
      const current = await readFile(output.path, 'utf8').catch(() => null)
      if (current !== output.content) {
        drifted.push(output.label)
      }
      continue
    }

    await writeFile(output.path, output.content, 'utf8')
    console.log(`✓ contracts/${output.label}`)
  }

  if (drifted.length > 0) {
    console.error(
      `✗ /contracts đã lệch với schema Zod: ${drifted.join(', ')}.\n` +
        '  Chạy `npm run contracts:build` trong /frontend rồi commit lại.',
    )
    process.exitCode = 1
    return
  }

  if (checkOnly) {
    console.log('✓ /contracts đồng bộ với schema Zod.')
  }
}

await main()
