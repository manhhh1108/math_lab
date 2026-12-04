const DECIMALS = [0, 1, 2, 3].map(
  (maximumFractionDigits) => new Intl.NumberFormat('vi-VN', { maximumFractionDigits }),
)

/** Viết số theo kiểu Việt Nam: dấu phẩy thập phân. */
export function formatNumber(value: number, decimals: 0 | 1 | 2 | 3 = 3): string {
  return DECIMALS[decimals]!.format(value)
}
