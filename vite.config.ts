import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'

// https://vite.dev/config/
export default defineConfig({
  plugins: [vue()],
  optimizeDeps: {
    include: ['pdf-lib', 'jszip', 'file-saver', 'browser-image-compression'],
  },
  build: {
    commonjsOptions: {
      transformMixedEsModules: true,
    },
  },
})
