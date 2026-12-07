import { beforeEach, describe, expect, it } from 'vitest'
import {
  DRAFT_MAX_AGE_MS,
  clearDraft,
  draftKey,
  loadDraft,
  saveDraft,
  specFingerprint,
} from './draftStore.ts'

const KEY = draftKey('hoc-sinh-1', 'bai-1')
const SNAPSHOT = { step: 'experiment' }

describe('draftStore', () => {
  beforeEach(() => localStorage.clear())

  it('mỗi học sinh, mỗi bài một bản lưu riêng để dùng chung máy không lẫn bài', () => {
    expect(draftKey('hoc-sinh-1', 'bai-1')).not.toBe(draftKey('hoc-sinh-2', 'bai-1'))
    expect(draftKey('hoc-sinh-1', 'bai-1')).not.toBe(draftKey('hoc-sinh-1', 'bai-2'))
  })

  it('đọc lại đúng bản đã lưu', () => {
    saveDraft(KEY, 'de-a', SNAPSHOT, 1_000)
    expect(loadDraft(KEY, 'de-a', 2_000)).toEqual(SNAPSHOT)
  })

  it('bỏ bản lưu khi giáo viên đã sửa đề', () => {
    saveDraft(KEY, 'de-a', SNAPSHOT, 1_000)
    expect(loadDraft(KEY, 'de-b', 2_000)).toBeNull()
    expect(localStorage.length).toBe(0)
  })

  it('bỏ bản lưu quá 30 ngày', () => {
    saveDraft(KEY, 'de-a', SNAPSHOT, 1_000)
    expect(loadDraft(KEY, 'de-a', 1_000 + DRAFT_MAX_AGE_MS + 1)).toBeNull()
  })

  it('bỏ qua dữ liệu hỏng thay vì làm sập trang', () => {
    localStorage.setItem(KEY, '{không phải JSON')
    expect(loadDraft(KEY, 'de-a', 0)).toBeNull()
  })

  it('xoá bản lưu sau khi nộp', () => {
    saveDraft(KEY, 'de-a', SNAPSHOT, 1_000)
    clearDraft(KEY)
    expect(loadDraft(KEY, 'de-a', 2_000)).toBeNull()
  })

  it('dấu vân tay đổi khi nội dung đề đổi', () => {
    expect(specFingerprint({ a: 1 })).toBe(specFingerprint({ a: 1 }))
    expect(specFingerprint({ a: 1 })).not.toBe(specFingerprint({ a: 2 }))
  })
})
