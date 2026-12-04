import { ApiError } from './auth/apiClient.ts'

/** `min-h-11` là 44px: mức tối thiểu để ngón tay chạm trúng trên điện thoại. */
export const buttonClass =
  'min-h-11 rounded-lg border border-rule bg-sheet px-3 py-2 text-sm font-medium hover:border-accent disabled:opacity-40'

export const primaryButtonClass =
  'rounded-lg bg-accent px-5 py-2.5 font-semibold text-on-accent enabled:hover:brightness-110 disabled:bg-rule disabled:text-muted'

export const inputClass = 'min-h-11 rounded-lg border border-rule bg-sheet px-3 py-2 text-sm'

export const panelClass = 'rounded-xl border border-rule bg-sheet p-5'

/** Câu báo lỗi cho người dùng; lỗi từ Backend đã viết sẵn bằng tiếng Việt. */
export function errorMessage(reason: unknown): string {
  return reason instanceof ApiError ? reason.message : 'Có lỗi xảy ra. Hãy thử lại.'
}
