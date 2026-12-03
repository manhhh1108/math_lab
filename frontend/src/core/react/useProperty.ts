import { useCallback, useSyncExternalStore } from 'react'
import type { ReadOnlyProperty } from '../state/Property.ts'

/**
 * Cầu nối từ lõi `Property` (TypeScript thuần) sang React (ADR-0002 §2.1).
 *
 * Dùng `useSyncExternalStore` để React đọc đúng giá trị mới nhất mà không cần
 * sao chép trạng thái vào `useState`. Chỉ các thành phần giao diện *thật sự*
 * hiển thị số liệu mới gọi hook này; lớp vẽ nặng (JSXGraph, Three.js) đăng ký
 * thẳng `property.subscribe(...)` để chạy 60fps ngoài chu kỳ render của React.
 */
export function useProperty<T>(property: ReadOnlyProperty<T>): T {
  const subscribe = useCallback(
    (onStoreChange: () => void) => property.subscribe(() => onStoreChange()),
    [property],
  )
  const getSnapshot = useCallback(() => property.value, [property])

  return useSyncExternalStore(subscribe, getSnapshot, getSnapshot)
}
