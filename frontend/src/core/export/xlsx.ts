/**
 * Tạo file Excel (.xlsx) ngay trên trình duyệt, không cần thư viện ngoài.
 *
 * Vì sao không xuất CSV? Excel trên máy Windows cài vùng Việt Nam dùng dấu phẩy
 * làm dấu thập phân và dấu chấm phẩy để ngăn cột: mở file CSV thì cả dòng dồn vào
 * một cột, còn điểm "6.67" biến thành chữ hoặc ngày tháng. File .xlsx lưu số đúng
 * kiểu số nên mở ở máy nào cũng giống nhau, giáo viên tính trung bình được ngay.
 *
 * Một file .xlsx thực chất là **một file nén zip chứa vài file XML** (chuẩn Office
 * Open XML, ISO/IEC 29500):
 *
 * ```text
 * [Content_Types].xml          khai báo mỗi file bên trong là loại gì
 * _rels/.rels                  chỉ đường tới sổ tính
 * xl/workbook.xml              sổ tính: danh sách trang tính
 * xl/_rels/workbook.xml.rels   chỉ đường từ sổ tính tới trang tính và kiểu chữ
 * xl/styles.xml                kiểu chữ (ở đây chỉ cần chữ thường và chữ đậm)
 * xl/worksheets/sheet1.xml     các ô của trang tính
 * ```
 *
 * Ở đây dùng zip kiểu "lưu nguyên, không nén" (method 0): đơn giản nhất mà Excel,
 * LibreOffice và Google Trang tính đều đọc được. Bảng điểm một lớp chỉ vài chục
 * KB nên không cần nén.
 */

export type XlsxCell = string | number | null

export interface XlsxSheet {
  /** Tên trang tính, tối đa 31 ký tự (giới hạn của Excel). */
  sheetName: string
  rows: XlsxCell[][]
  /** Chỉ số (từ 0) các dòng in đậm, ví dụ dòng tiêu đề cột. */
  boldRows?: number[]
  /** Độ rộng từng cột, tính theo số ký tự. */
  columnWidths?: number[]
}

export const XLSX_MIME = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'

export function buildXlsx(sheet: XlsxSheet): Uint8Array {
  const encoder = new TextEncoder()
  const files: [string, string][] = [
    ['[Content_Types].xml', CONTENT_TYPES],
    ['_rels/.rels', ROOT_RELS],
    ['xl/workbook.xml', workbookXml(sheet.sheetName)],
    ['xl/_rels/workbook.xml.rels', WORKBOOK_RELS],
    ['xl/styles.xml', STYLES],
    ['xl/worksheets/sheet1.xml', sheetXml(sheet)],
  ]
  return zipStored(files.map(([name, text]) => [name, encoder.encode(text)]))
}

/* ------------------------------------------------------------ Phần XML */

const XML_HEAD = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n'
const MAIN_NS = 'http://schemas.openxmlformats.org/spreadsheetml/2006/main'
const REL_NS = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships'
const PKG_REL_NS = 'http://schemas.openxmlformats.org/package/2006/relationships'

const CONTENT_TYPES =
  XML_HEAD +
  '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">' +
  '<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>' +
  '<Default Extension="xml" ContentType="application/xml"/>' +
  '<Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>' +
  '<Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>' +
  '<Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>' +
  '</Types>'

const ROOT_RELS =
  XML_HEAD +
  `<Relationships xmlns="${PKG_REL_NS}">` +
  `<Relationship Id="rId1" Type="${REL_NS}/officeDocument" Target="xl/workbook.xml"/>` +
  '</Relationships>'

const WORKBOOK_RELS =
  XML_HEAD +
  `<Relationships xmlns="${PKG_REL_NS}">` +
  `<Relationship Id="rId1" Type="${REL_NS}/worksheet" Target="worksheets/sheet1.xml"/>` +
  `<Relationship Id="rId2" Type="${REL_NS}/styles" Target="styles.xml"/>` +
  '</Relationships>'

/** Kiểu số 0: chữ thường; kiểu số 1: chữ đậm. */
const STYLES =
  XML_HEAD +
  `<styleSheet xmlns="${MAIN_NS}">` +
  '<fonts count="2"><font><sz val="11"/><name val="Calibri"/></font>' +
  '<font><b/><sz val="11"/><name val="Calibri"/></font></fonts>' +
  '<fills count="2"><fill><patternFill patternType="none"/></fill>' +
  '<fill><patternFill patternType="gray125"/></fill></fills>' +
  '<borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders>' +
  '<cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>' +
  '<cellXfs count="2"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/>' +
  '<xf numFmtId="0" fontId="1" fillId="0" borderId="0" xfId="0" applyFont="1"/></cellXfs>' +
  '<cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles>' +
  '</styleSheet>'

function workbookXml(sheetName: string): string {
  // Excel cấm các ký tự : \ / ? * [ ] trong tên trang tính.
  const name = sheetName.replace(/[:\\/?*[\]]/g, ' ').slice(0, 31) || 'Trang 1'
  return (
    XML_HEAD +
    `<workbook xmlns="${MAIN_NS}" xmlns:r="${REL_NS}">` +
    `<sheets><sheet name="${escapeXml(name)}" sheetId="1" r:id="rId1"/></sheets>` +
    '</workbook>'
  )
}

function sheetXml({ rows, boldRows = [], columnWidths = [] }: XlsxSheet): string {
  const bold = new Set(boldRows)
  const cols = columnWidths.length
    ? '<cols>' +
      columnWidths
        .map((width, index) => `<col min="${index + 1}" max="${index + 1}" width="${width}" customWidth="1"/>`)
        .join('') +
      '</cols>'
    : ''
  const body = rows
    .map((row, rowIndex) => {
      const style = bold.has(rowIndex) ? ' s="1"' : ''
      const cells = row
        .map((value, columnIndex) => {
          if (value === null || value === '') return ''
          const ref = `${columnName(columnIndex)}${rowIndex + 1}`
          if (typeof value === 'number') {
            // NaN/Infinity không phải số hợp lệ trong Excel: để ô trống.
            return Number.isFinite(value) ? `<c r="${ref}"${style}><v>${value}</v></c>` : ''
          }
          return `<c r="${ref}" t="inlineStr"${style}><is><t xml:space="preserve">${escapeXml(value)}</t></is></c>`
        })
        .join('')
      return `<row r="${rowIndex + 1}">${cells}</row>`
    })
    .join('')
  return XML_HEAD + `<worksheet xmlns="${MAIN_NS}">${cols}<sheetData>${body}</sheetData></worksheet>`
}

/** 0 → A, 25 → Z, 26 → AA: hệ cơ số 26 "không có chữ số 0" của Excel. */
function columnName(index: number): string {
  let name = ''
  for (let n = index + 1; n > 0; n = Math.floor((n - 1) / 26)) {
    name = String.fromCharCode(65 + ((n - 1) % 26)) + name
  }
  return name
}

function escapeXml(text: string): string {
  return (
    text
      // Ký tự điều khiển (trừ tab, xuống dòng) không hợp lệ trong XML: Excel sẽ báo file hỏng.
      // oxlint-disable-next-line no-control-regex
      .replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
  )
}

/* ------------------------------------------------------------ Phần zip */

const CRC_TABLE = (() => {
  const table = new Uint32Array(256)
  for (let n = 0; n < 256; n++) {
    let c = n
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1
    table[n] = c >>> 0
  }
  return table
})()

/**
 * Mã kiểm tra CRC-32 mà chuẩn zip yêu cầu cho từng tệp: phần mềm giải nén tính
 * lại và so sánh để biết tệp có bị hỏng trên đường truyền không.
 */
export function crc32(bytes: Uint8Array): number {
  let crc = 0xffffffff
  for (const byte of bytes) crc = CRC_TABLE[(crc ^ byte) & 0xff]! ^ (crc >>> 8)
  return (crc ^ 0xffffffff) >>> 0
}

/**
 * Đóng gói các tệp thành một file zip không nén.
 *
 * Cấu trúc: với mỗi tệp một "đầu tệp cục bộ" + nội dung; cuối file là "danh
 * mục trung tâm" liệt kê lại mọi tệp kèm vị trí, rồi "bản ghi kết thúc" chỉ
 * tới danh mục đó. Phần mềm đọc zip đi từ cuối file ngược lên.
 */
function zipStored(files: [string, Uint8Array][]): Uint8Array {
  const encoder = new TextEncoder()
  const locals: Uint8Array[] = []
  const centrals: Uint8Array[] = []
  let offset = 0

  for (const [name, data] of files) {
    const nameBytes = encoder.encode(name)
    const crc = crc32(data)

    const local = new Uint8Array(30 + nameBytes.length)
    const lv = new DataView(local.buffer)
    lv.setUint32(0, 0x04034b50, true) // chữ ký "đầu tệp cục bộ"
    lv.setUint16(4, 20, true) // cần bản zip 2.0 để đọc
    lv.setUint16(6, 0x0800, true) // cờ: tên tệp mã hoá UTF-8
    lv.setUint16(8, 0, true) // phương pháp 0: lưu nguyên
    lv.setUint16(10, 0, true) // giờ sửa (để 0)
    lv.setUint16(12, 0x21, true) // ngày sửa: 01/01/1980
    lv.setUint32(14, crc, true)
    lv.setUint32(18, data.length, true) // cỡ sau nén
    lv.setUint32(22, data.length, true) // cỡ gốc
    lv.setUint16(26, nameBytes.length, true)
    lv.setUint16(28, 0, true)
    local.set(nameBytes, 30)
    locals.push(local, data)

    const central = new Uint8Array(46 + nameBytes.length)
    const cv = new DataView(central.buffer)
    cv.setUint32(0, 0x02014b50, true) // chữ ký "danh mục trung tâm"
    cv.setUint16(4, 20, true)
    cv.setUint16(6, 20, true)
    cv.setUint16(8, 0x0800, true)
    cv.setUint16(10, 0, true)
    cv.setUint16(12, 0, true)
    cv.setUint16(14, 0x21, true)
    cv.setUint32(16, crc, true)
    cv.setUint32(20, data.length, true)
    cv.setUint32(24, data.length, true)
    cv.setUint16(28, nameBytes.length, true)
    cv.setUint32(42, offset, true) // tệp này bắt đầu ở đâu trong file
    central.set(nameBytes, 46)
    centrals.push(central)

    offset += local.length + data.length
  }

  const centralSize = centrals.reduce((sum, part) => sum + part.length, 0)
  const end = new Uint8Array(22)
  const ev = new DataView(end.buffer)
  ev.setUint32(0, 0x06054b50, true) // chữ ký "kết thúc"
  ev.setUint16(8, files.length, true)
  ev.setUint16(10, files.length, true)
  ev.setUint32(12, centralSize, true)
  ev.setUint32(16, offset, true)

  const parts = [...locals, ...centrals, end]
  const out = new Uint8Array(parts.reduce((sum, part) => sum + part.length, 0))
  let at = 0
  for (const part of parts) {
    out.set(part, at)
    at += part.length
  }
  return out
}
