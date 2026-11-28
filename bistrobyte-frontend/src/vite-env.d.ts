/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_API_BASE_URL?: string
  readonly VITE_USE_API_PROXY?: string
  readonly VITE_API_TIMEOUT_MS?: string
  readonly VITE_TRACKING_POLL_MS?: string
  readonly VITE_KITCHEN_POLL_MS?: string
  readonly VITE_CURRENCY?: string
  readonly VITE_LOCALE?: string
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}
