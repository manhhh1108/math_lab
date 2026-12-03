/// <reference types="vitest/config" />
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { fileURLToPath } from 'node:url'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss()],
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
    },
  },
  test: {
    environment: 'jsdom',
    globals: true,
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
})
