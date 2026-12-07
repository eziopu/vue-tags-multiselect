import { defineConfig } from 'vite';
import { fileURLToPath, URL } from 'node:url';
import vue from '@vitejs/plugin-vue'

// https://vitejs.dev/config/
export default defineConfig({
  base: '/vue-tags-multiselect/',
  plugins: [
    vue(),
    // 根目錄 package.json 的 "sideEffects": ["**/*.css"] 是寫給套件使用端的，demo 在同一個 package 裡也被套用：
    // 只 import、沒用到匯出的 vendors 腳本（prettify 靠它設定全域 PR）打包時會被丟掉，這裡標回有副作用。
    // 改用 build.rolldownOptions.treeshake.moduleSideEffects 沒用：Vite 依 package.json 給的判斷優先
    {
      name: 'demo:keep-vendor-side-effects',
      transform(code, id) {
        if (id.includes('/demo/vendors/')) return { code, moduleSideEffects: true }
      },
    },
  ],
  root: 'demo',
  resolve: {
    alias: {
      '@models': fileURLToPath(new URL('./models', import.meta.url)),
      '@tools': fileURLToPath(new URL('./components/tools', import.meta.url)),
    },
  },
  server: {
    host: '0.0.0.0',
    watch: {
      usePolling: true,
    },
  },
  build: {
    outDir: '../docs',
    rolldownOptions: {
      input: {
        // 用絕對路徑：dev 的依賴掃描以 root（demo/）為基準、build 以 cwd 為基準，相對路徑兩邊會不一致
        app: fileURLToPath(new URL('./index.html', import.meta.url)),
      },
    },
  },
});
