const env = import.meta.env

function toNumber(value: string | undefined, fallback: number): number {
  if (value === undefined || value.trim() === '') return fallback
  const parsed = Number(value)
  return Number.isFinite(parsed) && parsed >= 0 ? parsed : fallback
}

const gatewayUrl = (env.VITE_API_BASE_URL || 'http://localhost:8080').replace(/\/+$/, '')
const useProxy = env.VITE_USE_API_PROXY !== 'false'

export const config = {
  /** The API Gateway URL — the only backend address the frontend knows about. */
  gatewayUrl,
  /** When proxying, the browser uses relative /api URLs and Vite forwards them to the gateway. */
  useProxy,
  apiBaseUrl: useProxy ? '' : gatewayUrl,
  timeoutMs: toNumber(env.VITE_API_TIMEOUT_MS, 15_000),
  trackingPollMs: toNumber(env.VITE_TRACKING_POLL_MS, 15_000),
  kitchenPollMs: toNumber(env.VITE_KITCHEN_POLL_MS, 20_000),
  currency: env.VITE_CURRENCY || 'INR',
  locale: env.VITE_LOCALE || 'en-IN',
} as const
