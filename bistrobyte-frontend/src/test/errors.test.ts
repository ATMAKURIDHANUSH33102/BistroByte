import { AxiosError, AxiosHeaders, type InternalAxiosRequestConfig } from 'axios'
import { describe, expect, it } from 'vitest'
import { ApiError, friendlyBackendMessage, toApiError } from '../api/errors'

/** Builds an AxiosError carrying a response shaped like the services' GlobalExceptionHandler output. */
function httpError(status: number, data: unknown, { authenticated = true } = {}) {
  const headers = new AxiosHeaders()
  if (authenticated) headers.set('Authorization', 'Bearer token')
  const config = { headers } as InternalAxiosRequestConfig
  return new AxiosError('Request failed', 'ERR_BAD_RESPONSE', config, {}, { status, statusText: '', data, headers: {}, config })
}

describe('toApiError', () => {
  it('maps bean-validation failures to field errors', () => {
    const error = toApiError(
      httpError(400, { status: 400, error: 'Validation Failed', details: { 'items[0].quantity': 'Quantity must be at least 1' } }),
    )
    expect(error.kind).toBe('validation')
    expect(error.fieldErrors).toEqual({ 'items[0].quantity': 'Quantity must be at least 1' })
    expect(error.message).toBe('Quantity must be at least 1')
  })

  it('treats the Order Service "not found" 400 as not-found', () => {
    const error = toApiError(httpError(400, { status: 400, error: 'Bad Request', message: 'Order not found with id: 999' }))
    expect(error.kind).toBe('not-found')
    expect(error.message).toBe('Order not found with id: 999')
  })

  it('keeps the sold-out message from the Order Service', () => {
    const message = "Menu item 'Mango Lassi' (ID: 4) is currently sold out and unavailable for ordering"
    const error = toApiError(httpError(400, { status: 400, error: 'Order Processing Error', message }))
    expect(error).toMatchObject({ kind: 'bad-request', message })
  })

  it('rewrites the nested Menu Service error for unknown menu items', () => {
    const raw = 'Menu item with ID 999 could not be retrieved: 404 : "{\\"error\\":\\"Not Found\\"}"'
    expect(toApiError(httpError(400, { message: raw })).message).toBe(
      'Menu item #999 is no longer on the menu. Remove it from your cart and try again.',
    )
  })

  it('explains an empty-body 403 honestly for signed-in and signed-out users', () => {
    const signedIn = toApiError(httpError(403, ''))
    expect(signedIn.kind).toBe('forbidden')
    expect(signedIn.authenticated).toBe(true)
    expect(signedIn.message).toMatch(/not allowed|no longer accepted/)

    const signedOut = toApiError(httpError(403, '', { authenticated: false }))
    expect(signedOut.message).toBe('Please sign in to continue.')
  })

  it('uses the backend message for a 403 raised by an ownership check', () => {
    const error = toApiError(httpError(403, { status: 403, message: 'You do not have permission to access or modify this order' }))
    expect(error.message).toBe('You do not have permission to access or modify this order')
  })

  it('maps login failures and conflicts', () => {
    expect(toApiError(httpError(401, { message: 'Invalid username or password' }, { authenticated: false }))).toMatchObject({
      kind: 'unauthorized',
      message: 'Invalid username or password',
    })
    expect(toApiError(httpError(409, { message: "Username 'bob' is already taken" }))).toMatchObject({
      kind: 'conflict',
      message: "Username 'bob' is already taken",
    })
  })

  it('never shows Java internals from a 500', () => {
    const error = toApiError(httpError(500, { message: "Failed to convert value of type 'java.lang.String' to required type" }))
    expect(error.kind).toBe('server')
    expect(error.message).not.toMatch(/java|convert/i)
  })

  it('distinguishes a stopped gateway (bare proxy 502) from a service still registering (503)', () => {
    expect(toApiError(httpError(502, '')).kind).toBe('network')
    expect(toApiError(httpError(503, { status: 503, error: 'Service Unavailable' })).kind).toBe('unavailable')
  })

  it('handles transport failures', () => {
    const config = { headers: new AxiosHeaders() } as InternalAxiosRequestConfig
    expect(toApiError(new AxiosError('timeout', 'ECONNABORTED', config)).kind).toBe('timeout')
    expect(toApiError(new AxiosError('Network Error', 'ERR_NETWORK', config)).kind).toBe('network')
  })

  it('passes ApiError through unchanged', () => {
    const original = new ApiError({ kind: 'session-expired', message: 'x' })
    expect(toApiError(original)).toBe(original)
  })
})

describe('friendlyBackendMessage', () => {
  it('truncates very long messages', () => {
    expect(friendlyBackendMessage('a'.repeat(400)).length).toBeLessThanOrEqual(221)
  })
})
