import { fileURLToPath, URL } from 'node:url'

import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import vueDevTools from 'vite-plugin-vue-devtools'

const repositoryName = process.env.GITHUB_REPOSITORY?.split('/').pop()
const base =
  process.env.GITHUB_ACTIONS === 'true' && repositoryName ? `/${repositoryName}/` : '/'

// https://vite.dev/config/
export default defineConfig({
  base,
  plugins: [
    vue(),
    vueDevTools(),
    {
      name: 'admin-preview-history-fallback',
      configurePreviewServer(server) {
        server.middlewares.use((req, _res, next) => {
          const pathname = req.url?.split('?')[0]
          if (
            req.method === 'GET' &&
            req.headers.accept?.includes('text/html') &&
            pathname &&
            (pathname === '/admin' || pathname.startsWith('/admin/'))
          ) {
            req.url = '/admin/index.html'
          }
          next()
        })
      },
    },
  ],
  server: {
    port: 5173,
    strictPort: true,
    proxy: {
      '/admin': {
        target: 'http://127.0.0.1:5174',
        changeOrigin: true,
        ws: true,
      },
    },
  },
  preview: {
    proxy: {},
  },
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
})
