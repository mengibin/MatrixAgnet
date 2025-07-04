import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import { resolve } from 'path'

export default defineConfig({
  plugins: [vue()],
  resolve: {
    alias: {
      '@': resolve(__dirname, 'src'),
    },
  },
  server: {
    port: 3000,
    open: true,
    // 代理配置，解决跨域问题
    proxy: {
      // 所有以 /api 开头的请求都会被代理到后端服务
      '/api': {
        target: 'http://localhost:8000', // 这里改为您的后端服务地址
        changeOrigin: true,
        secure: false,
        // 如果后端没有 /api 前缀，可以通过 rewrite 去掉
        // rewrite: (path) => path.replace(/^\/api/, ''),
      },
    },
  },
}) 