/// <reference types="vitest/config" />
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig, loadEnv, type ProxyOptions } from 'vite'

// The BistroByte API Gateway (Spring Cloud Gateway) has no CORS configuration, so a
// browser on another origin cannot call it directly (preflight requests get 403).
// In development and preview we therefore proxy /api through Vite to the gateway:
// the browser only ever talks to the Vite origin, and Vite forwards to the gateway.
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')
  const gateway = env.VITE_API_BASE_URL || 'http://localhost:8080'

  const apiProxy: Record<string, ProxyOptions> = {
    '/api': {
      target: gateway,
      changeOrigin: true,
      configure: (proxy) => {
        // Forward as a same-origin, server-to-server call so the gateway never
        // applies cross-origin processing to proxied requests.
        proxy.on('proxyReq', (proxyReq) => {
          proxyReq.removeHeader('origin')
        })
      },
    },
  }

  return {
    plugins: [react(), tailwindcss()],
    server: { port: 5173, proxy: apiProxy },
    preview: { port: 4173, proxy: apiProxy },
    test: {
      environment: 'jsdom',
      globals: false,
      setupFiles: ['./src/test/setup.ts'],
      css: false,
    },
  }
})
