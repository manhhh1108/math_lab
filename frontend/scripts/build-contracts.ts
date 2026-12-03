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

async function main(): Promise<void> {
  const checkOnly = process.argv.includes('--check')
  await mkdir(CONTRACTS_DIR, { recursive: true })

  const drifted: string[] = []

  for (const target of TARGETS) {
    const path = join(CONTRACTS_DIR, target.fileName)
    const next = render(target)

    if (checkOnly) {
      const current = await readFile(path, 'utf8').catch(() => null)
      if (current !== next) {
        drifted.push(target.fileName)
      }
      continue
    }

    await writeFile(path, next, 'utf8')
    console.log(`✓ contracts/${target.fileName}`)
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
