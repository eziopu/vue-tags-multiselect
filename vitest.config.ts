import { fileURLToPath, URL } from 'node:url'
import { defineConfig } from 'vitest/config'
import { playwright } from '@vitest/browser-playwright'
import vue from '@vitejs/plugin-vue'

// 獨立於 vite.config.js：那份帶 vite-plugin-dts，測試不需要產生型別檔
export default defineConfig({
  plugins: [vue()],
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
      // 測試用 template 字串組裝 dropdown／option，需要含 runtime compiler 的 Vue build
      vue: 'vue/dist/vue.esm-bundler.js',
    },
  },
  test: {
    projects: [
      // 大部分測試：jsdom，快
      {
        extends: true,
        test: { name: 'unit', environment: 'jsdom', include: ['tests/unit/**/*.spec.ts'] },
      },
      // jsdom 測不到的（版面、捲動、真的焦點與 Tab、CSS、媒體查詢）：在 Chromium 裡跑
      {
        extends: true,
        test: {
          name: 'browser',
          include: ['tests/browser/**/*.spec.ts'],
          browser: {
            enabled: true,
            headless: true,
            provider: playwright(),
            instances: [{ browser: 'chromium' }],
          },
        },
      },
    ],
    coverage: {
      provider: 'v8',
      include: ['src/**/*.{ts,vue}'],
      reporter: ['text', 'html'],
    },
  },
})
