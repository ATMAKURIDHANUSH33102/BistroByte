import axios from 'axios'
import { config } from '../app/config'
import type { BackendErrorBody } from '../types/api'

export type ApiErrorKind =
  | 'network'
  | 'timeout'
  | 'cancelled'
  | 'session-expired'
  | 'unauthorized'
  | 'forbidden'
  | 'not-found'
  | 'validation'
  | 'conflict'
  | 'bad-request'
  | 'unavailable'
  | 'server'
  | 'unknown'

interface ApiErrorInit {
  kind: ApiErrorKind
  message: string
  status?: number
  fieldErrors?: Record<string, string>
  /** Whether the failed request carried a bearer token. */
  authenticated?: boolean
}

/** A backend or transport failure, normalised into something the UI can explain. */
export class ApiError extends Error {
  readonly kind: ApiErrorKind
  readonly status: number | undefined
  readonly fieldErrors: Record<string, string>
  readonly authenticated: boolean

  constructor(init: ApiErrorInit) {
    super(init.message)
    this.name = 'ApiError'
    this.kind = init.kind
    this.status = init.status
    this.fieldErrors = init.fieldErrors ?? {}
    this.authenticated = init.authenticated ?? false
  }
}

const MAX_MESSAGE_LENGTH = 220

/** Messages that look like Java internals are never shown verbatim. */
function looksTechnical(message: string): boolean {
  return /exception|java\.|org\.springframework|JSON parse error|Failed to convert|Cannot deserialize|could not execute|SQL/i.test(
    message,
  )
}

/**
 * Turns known backend messages into customer-friendly copy. The Order Service
 * embeds the Menu Service's raw error body when a menu item id is unknown, e.g.
 * `Menu item with ID 999 could not be retrieved: 404 : "{...}"`.
 */
export function friendlyBackendMessage(message: string): string {
  const missingItem = /^Menu item with ID (\d+) could not be retrieved/i.exec(message)
  if (missingItem) {
    return `Menu item #${missingItem[1]} is no longer on the menu. Remove it from your cart and try again.`
  }
  if (looksTechnical(message)) {
    return 'The request could not be processed. Please check the details and try again.'
  }
  return message.length > MAX_MESSAGE_LENGTH ? `${message.slice(0, MAX_MESSAGE_LENGTH)}…` : message
}

function readBody(data: unknown): BackendErrorBody | null {
  if (data && typeof data === 'object' && !Array.isArray(data)) return data as BackendErrorBody
  if (typeof data === 'string' && data.trim().startsWith('{')) {
    try {
      return JSON.parse(data) as BackendErrorBody
    } catch {
      return null
    }
  }
  return null
}

const gatewayHint = config.useProxy
  ? `the BistroByte API Gateway (${config.gatewayUrl}, via the dev-server proxy)`
  : `the BistroByte API Gateway at ${config.gatewayUrl}`

export function toApiError(error: unknown): ApiError {
  if (error instanceof ApiError) return error

  if (axios.isCancel(error)) {
    return new ApiError({ kind: 'cancelled', message: 'The request was cancelled.' })
  }

  if (!axios.isAxiosError(error)) {
    return new ApiError({
      kind: 'unknown',
      message: error instanceof Error ? error.message : 'Something unexpected went wrong.',
    })
  }

  const authenticated = Boolean(error.config?.headers?.Authorization)

  if (error.code === 'ECONNABORTED' || error.code === 'ETIMEDOUT') {
    return new ApiError({
      kind: 'timeout',
      authenticated,
      message: 'The server took too long to respond. Check your connection and try again.',
    })
  }

  const response = error.response
  if (!response) {
    return new ApiError({
      kind: 'network',
      authenticated,
      message: `Can't reach ${gatewayHint}. Make sure the backend services are running, then try again.`,
    })
  }

  const status = response.status
  const body = readBody(response.data)
  const backendMessage = typeof body?.message === 'string' ? body.message : undefined
  const details = body?.details && typeof body.details === 'object' ? body.details : undefined

  // The dev/preview proxy answers a bare 502 when the gateway itself is not running.
  if (status === 502 && !body) {
    return new ApiError({
      kind: 'network',
      status,
      authenticated,
      message: `Can't reach ${gatewayHint}. Make sure the gateway and backend services are running, then try again.`,
    })
  }

  // The gateway answers 503 while a service is down or not yet registered with Eureka.
  if (status === 502 || status === 503 || status === 504) {
    return new ApiError({
      kind: 'unavailable',
      status,
      authenticated,
      message:
        'A BistroByte service is unavailable right now. It may still be starting up or registering with Eureka — try again in a moment.',
    })
  }

  if (status === 400 && details && Object.keys(details).length > 0) {
    const fieldErrors = Object.fromEntries(
      Object.entries(details).map(([field, msg]) => [field, String(msg)]),
    )
    const messages = Object.values(fieldErrors)
    return new ApiError({
      kind: 'validation',
      status,
      authenticated,
      fieldErrors,
      message: messages.length === 1 ? messages[0]! : 'Some details need attention. Please review the highlighted fields.',
    })
  }

  if (status === 401) {
    return new ApiError({
      kind: 'unauthorized',
      status,
      authenticated,
      message: backendMessage ?? 'Your session is no longer valid. Please sign in again.',
    })
  }

  if (status === 403) {
    // Spring Security answers 403 with an empty body both for a missing/invalid/expired
    // token and for a valid token with the wrong role, so we say both possibilities honestly.
    return new ApiError({
      kind: 'forbidden',
      status,
      authenticated,
      message:
        backendMessage ??
        (authenticated
          ? "The server refused this request: either your account isn't allowed to do this, or your sign-in is no longer accepted. Sign in again if you think you should have access."
          : 'Please sign in to continue.'),
    })
  }

  if (status === 404 || (status === 400 && backendMessage && /not found/i.test(backendMessage))) {
    return new ApiError({
      kind: 'not-found',
      status,
      authenticated,
      message: backendMessage ? friendlyBackendMessage(backendMessage) : 'We could not find what you were looking for.',
    })
  }

  if (status === 409) {
    return new ApiError({
      kind: 'conflict',
      status,
      authenticated,
      message: backendMessage ? friendlyBackendMessage(backendMessage) : 'That conflicts with existing data.',
    })
  }

  if (status >= 400 && status < 500) {
    return new ApiError({
      kind: 'bad-request',
      status,
      authenticated,
      message: backendMessage ? friendlyBackendMessage(backendMessage) : 'The request could not be completed.',
    })
  }

  return new ApiError({
    kind: 'server',
    status,
    authenticated,
    message: 'The server ran into a problem handling this request. Please try again shortly.',
  })
}

export function isApiError(error: unknown): error is ApiError {
  return error instanceof ApiError
}
