import { defineConfig } from 'vite';
import { fileURLToPath, URL } from 'node:url';
import vue from '@vitejs/plugin-vue'

// https://vitejs.dev/config/
export default defineConfig({
  base: '/vue-tags-multiselect/',
  plugins: [vue()],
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
