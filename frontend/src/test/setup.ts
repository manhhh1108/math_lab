import { configure } from '@testing-library/react'
import '@testing-library/jest-dom/vitest'

// findBy*/waitFor mặc định chỉ chờ 1 giây. Màn hình bài thí nghiệm dựng cả bộ
// mô phỏng nên khi cả bộ test chạy song song (máy bận) có lúc mất hơn 1 giây,
// và test đỏ ngẫu nhiên dù giao diện không sai. testTimeout trong vite.config.ts
// đã nâng lên 20 giây vì cùng lí do; đây là phần tương ứng của Testing Library.
// Test qua thì vẫn xong ngay khi phần tử xuất hiện, không chậm thêm chút nào.
configure({ asyncUtilTimeout: 5_000 })
