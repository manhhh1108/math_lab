// Không đụng tới DOM: chạy trên Node cho nhanh.
// @vitest-environment node
import { describe, expect, it } from 'vitest'
import { buildXlsx, crc32 } from './xlsx.ts'

/** Đọc các tệp trong một file zip "không nén" (đủ cho test, không dùng ngoài test). */
function unzipStored(bytes: Uint8Array): Map<string, { text: string; crc: number }> {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength)
  const eocd = bytes.length - 22
  expect(view.getUint32(eocd, true)).toBe(0x06054b50)
  const count = view.getUint16(eocd + 10, true)
  let at = view.getUint32(eocd + 16, true)
  const files = new Map<string, { text: string; crc: number }>()
  const decoder = new TextDecoder()
  for (let index = 0; index < count; index++) {
    expect(view.getUint32(at, true)).toBe(0x02014b50)
    const crc = view.getUint32(at + 16, true)
    const size = view.getUint32(at + 20, true)
    const nameLength = view.getUint16(at + 28, true)
    const local = view.getUint32(at + 42, true)
    const name = decoder.decode(bytes.subarray(at + 46, at + 46 + nameLength))
    const dataStart = local + 30 + view.getUint16(local + 26, true) + view.getUint16(local + 28, true)
    const data = bytes.subarray(dataStart, dataStart + size)
    expect(crc32(data)).toBe(crc)
    files.set(name, { text: decoder.decode(data), crc })
    at += 46 + nameLength + view.getUint16(at + 30, true) + view.getUint16(at + 32, true)
  }
  return files
}

describe('crc32', () => {
  it('khớp giá trị kiểm tra chuẩn của CRC-32 (ISO-HDLC)', () => {
    expect(crc32(new TextEncoder().encode('123456789'))).toBe(0xcbf43926)
  })
})

describe('buildXlsx', () => {
  const bytes = buildXlsx({
    sheetName: 'Kết quả',
    rows: [
      ['Họ tên', 'Điểm'],
      ['Nguyễn Văn A & <B>', 6.67],
      ['Trần "C"', null],
    ],
    boldRows: [0],
    columnWidths: [24, 8],
  })
  const files = unzipStored(bytes)

  it('có đủ các phần tối thiểu của một file Excel', () => {
    expect([...files.keys()].sort()).toEqual([
      '[Content_Types].xml',
      '_rels/.rels',
      'xl/_rels/workbook.xml.rels',
      'xl/styles.xml',
      'xl/workbook.xml',
      'xl/worksheets/sheet1.xml',
    ])
  })

  it('ghi số thành ô số để tính trung bình được, chữ thành ô chữ', () => {
    const sheet = files.get('xl/worksheets/sheet1.xml')!.text
    expect(sheet).toContain('<c r="B2"><v>6.67</v></c>')
    expect(sheet).toContain('<c r="A1" t="inlineStr" s="1"><is><t xml:space="preserve">Họ tên</t></is></c>')
  })

  it('thoát ký tự đặc biệt của XML và bỏ ô trống', () => {
    const sheet = files.get('xl/worksheets/sheet1.xml')!.text
    expect(sheet).toContain('Nguyễn Văn A &amp; &lt;B&gt;')
    expect(sheet).toContain('Trần &quot;C&quot;')
    expect(sheet).not.toContain('r="B3"')
  })

  it('đặt tên trang tính và độ rộng cột', () => {
    expect(files.get('xl/workbook.xml')!.text).toContain('name="Kết quả"')
    expect(files.get('xl/worksheets/sheet1.xml')!.text).toContain(
      '<col min="1" max="1" width="24" customWidth="1"/>',
    )
  })

  it('đặt tên cột đúng kiểu Excel sau cột Z', () => {
    const wide = unzipStored(buildXlsx({ sheetName: 'A', rows: [Array.from({ length: 28 }, () => 1)] }))
    const sheet = wide.get('xl/worksheets/sheet1.xml')!.text
    expect(sheet).toContain('r="Z1"')
    expect(sheet).toContain('r="AA1"')
    expect(sheet).toContain('r="AB1"')
  })
})
