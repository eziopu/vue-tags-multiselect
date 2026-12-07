import { fileURLToPath, URL } from 'node:url';
import { defineConfig } from 'vite';

import vue from '@vitejs/plugin-vue';
import dts from 'vite-plugin-dts';

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [
    vue(),
    // 型別分 ESM（.d.mts）與 CJS（.d.cts）兩份，相對 import 改寫成帶副檔名（./main.mjs），
    // node16／nodenext 解析才找得到；package.json 的 exports 依 import／require 指向各自的一份
    dts({
      include: ['src'],
      tsconfigPath: './tsconfig.json',
      cleanVueFileName: true,
      outDirs: [
        { dir: 'dist/types', moduleFormat: 'esm' },
        { dir: 'dist/types', moduleFormat: 'cjs' },
      ],
      compilerOptions: {
        noImplicitAny: false,
      },
    }),
  ],
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
  build: {
    // Vite 預設的 baseline-widely-available 是 Chrome 111，會把 :dir(rtl) 轉成只認 lang 的 :lang(ar…)，
    // dir="rtl" 就失效；:dir() 從 Chrome／Edge 120 起支援（Firefox、Safari 更早），CSS 目標拉到這裡
    cssTarget: ['chrome120', 'edge120', 'firefox114', 'safari16.4', 'ios16.4'],
    lib: {
      entry: 'src/index.ts',
      // UMD 的全域變數名稱（CDN 用 <script> 載入時是 window.VueTagsMultiselect）
      name: 'VueTagsMultiselect',
      fileName: 'vue-tags-multiselect',
    },
    rolldownOptions: {
      external: ['vue'],
      output: {
        exports: 'named',
        globals: {
          vue: 'Vue'
        },
        assetFileNames: (assetInfo) => {
          if (assetInfo.names?.[0]?.endsWith('.css')) {
            return 'style.css'
          }
          return assetInfo.names?.[0] ?? '[name][extname]'
        },
      },
    },
  },
});
