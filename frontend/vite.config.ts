/// <reference types="vitest/config" />
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { fileURLToPath } from 'node:url'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig(({ mode }) => ({
  plugins: [react(), tailwindcss()],
  // `npm run build:dung-thu` dựng bản chỉ có bài mẫu, không cần backend, để đặt
  // trên Cloudflare Pages (docs/dua-len-mang.md). Gắn cờ ở đây thay vì dùng file
  // .env.dung-thu vì .gitignore cố ý bỏ qua mọi file .env.*.
  ...(mode === 'dung-thu' && {
    define: { 'import.meta.env.VITE_DUNG_THU': JSON.stringify('true') },
  }),
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
  server: {
    proxy: {
      // Backend Spring Boot chạy ở cổng 8080 (xem docker-compose.yml)
      '/api': {
        target: process.env.VITE_API_PROXY_TARGET ?? 'http://localhost:8080',
        changeOrigin: true,
      },
      // Trình chiếu đồng bộ chạy trên WebSocket; thiếu `ws: true` thì bắt tay
      // nâng cấp giao thức không tới được backend và cả lớp không nhận được gì.
      '/ws': {
        target: process.env.VITE_API_PROXY_TARGET ?? 'http://localhost:8080',
        changeOrigin: true,
        ws: true,
      },
    },
  },
  test: {
    environment: 'jsdom',
    globals: true,
    // Mặc định 5 giây là không đủ. Các test dựng màn hình bài thí nghiệm phải
    // chờ `import()` động nạp chunk engine (JSXGraph ~1 MB, Three.js ~0,6 MB);
    // chạy một mình thì nhanh, nhưng cả bộ chạy song song thì vượt 5 giây và
    // đỏ một cách ngẫu nhiên. Đây là chờ việc có thật, không phải test chậm vì
    // viết dở.
    testTimeout: 20_000,
    // Pool mặc định (`forks` + isolate) bị lỗi trên Windows + Node 24 ở đây:
    // mọi file test đỏ cùng lúc với "Cannot read properties of undefined
    // (reading 'config')" vì runner không khởi tạo được trong worker.
    // `vmThreads` chạy mỗi file trong một VM context riêng nên vẫn cách ly
    // được trạng thái toàn cục giữa các file, khác với `isolate: false`.
    pool: 'vmThreads',
    setupFiles: ['./src/test/setup.ts'],
    include: ['src/**/*.{test,spec}.{ts,tsx}'],
    coverage: {
      provider: 'v8',
      include: ['src/core/**'],
    },
  },
}))
