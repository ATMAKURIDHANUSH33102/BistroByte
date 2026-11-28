import type { AxiosAdapter, InternalAxiosRequestConfig } from 'axios'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { authApi } from '../api/authApi'
import { http } from '../api/client'
import { menuApi } from '../api/menuApi'
import { orderApi } from '../api/orderApi'
import { sessionStore } from '../api/session'

/**
 * Request-construction tests: a capturing transport records exactly what the API
 * modules would send to the gateway (method, URL, query, headers, JSON body) so it
 * can be compared with the backend DTOs. No backend behaviour is simulated — the
 * transport only acknowledges with an empty 204.
 */
let captured: InternalAxiosRequestConfig[] = []
const originalAdapter = http.defaults.adapter

const capture: AxiosAdapter = async (config) => {
  captured.push(config)
  return { data: null, status: 204, statusText: 'No Content', headers: {}, config }
}

function last() {
  const config = captured.at(-1)
  if (!config) throw new Error('no request captured')
  return {
    method: config.method?.toUpperCase(),
    url: config.url,
    params: config.params as Record<string, string> | undefined,
    auth: config.headers.get('Authorization'),
    body: typeof config.data === 'string' ? (JSON.parse(config.data) as unknown) : config.data,
  }
}

function signIn(role: 'CUSTOMER' | 'STAFF' | 'ADMIN', expiresAt: number | null = Date.now() + 60_000) {
  sessionStore.set({ token: `header.payload.${role.toLowerCase()}-signature`, username: 'tester', role, expiresAt })
}

beforeEach(() => {
  captured = []
  http.defaults.adapter = capture
})

afterEach(() => {
  http.defaults.adapter = originalAdapter
  sessionStore.clear('logout')
})

describe('authApi', () => {
  it('logs in without attaching a bearer token, sending only LoginRequest fields', async () => {
    signIn('CUSTOMER')
    await authApi.login({ username: 'alice', password: 'secret1' })
    const req = last()
    expect(req.method).toBe('POST')
    expect(req.url).toBe('/api/users/login')
    expect(req.auth).toBeFalsy()
    expect(req.body).toEqual({ username: 'alice', password: 'secret1' })
  })

  it('never sends a role when registering (backend default CUSTOMER applies)', async () => {
    await authApi.register({ username: 'alice', email: 'alice@example.test', password: 'secret1', role: 'ADMIN' } as never)
    const req = last()
    expect(req.url).toBe('/api/users/register')
    expect(req.body).toEqual({ username: 'alice', email: 'alice@example.test', password: 'secret1' })
    expect(req.body).not.toHaveProperty('role')
  })
})

describe('menuApi', () => {
  it('uses the real category/available query parameters', async () => {
    await menuApi.list({ category: 'DESSERT', available: true })
    expect(last()).toMatchObject({ method: 'GET', url: '/api/menu', params: { category: 'DESSERT', available: 'true' } })

    await menuApi.list({})
    expect(last().params).toEqual({})
  })

  it('patches availability with the AvailabilityRequest body and the bearer token', async () => {
    signIn('STAFF')
    await menuApi.setAvailability(4, false)
    const req = last()
    expect(req).toMatchObject({ method: 'PATCH', url: '/api/menu/4/availability', body: { available: false } })
    expect(req.auth).toBe('Bearer header.payload.staff-signature')
  })
})

describe('orderApi', () => {
  it('creates an order with exactly the CreateOrderRequest shape', async () => {
    signIn('CUSTOMER')
    await orderApi.create({ channel: 'DINE_IN', chefType: 'ITALIAN', tableNumber: 5, items: [{ menuItemId: 1, quantity: 2 }], specialInstructions: 'Less spicy' })
    const req = last()
    expect(req).toMatchObject({ method: 'POST', url: '/api/orders' })
    expect(req.body).toEqual({ channel: 'DINE_IN', chefType: 'ITALIAN', tableNumber: 5, items: [{ menuItemId: 1, quantity: 2 }], specialInstructions: 'Less spicy' })
    expect(req.auth).toBe('Bearer header.payload.customer-signature')
  })

  it('sends combined status and channel filters as query parameters', async () => {
    signIn('STAFF')
    await orderApi.list({ status: 'PREPARING', channel: 'DINE_IN' })
    expect(last()).toMatchObject({ url: '/api/orders', params: { status: 'PREPARING', channel: 'DINE_IN' } })
  })

  it('updates status with OrderStatusUpdateRequest and cancels with an empty PATCH', async () => {
    signIn('STAFF')
    await orderApi.updateStatus(12, 'READY_FOR_PICKUP')
    expect(last()).toMatchObject({ method: 'PATCH', url: '/api/orders/12/status', body: { status: 'READY_FOR_PICKUP' } })

    await orderApi.cancel(12)
    expect(last()).toMatchObject({ method: 'PATCH', url: '/api/orders/12/cancel' })
  })

  it('encodes order numbers in lookup paths', async () => {
    signIn('CUSTOMER')
    await orderApi.getByNumber('ORD-1/2')
    expect(last().url).toBe('/api/orders/number/ORD-1%2F2')
  })
})

describe('session handling in the client', () => {
  it('refuses to send an expired token and ends the session', async () => {
    signIn('CUSTOMER', Date.now() - 1_000)
    await expect(orderApi.list()).rejects.toMatchObject({ kind: 'session-expired' })
    expect(captured).toHaveLength(0)
    expect(sessionStore.get()).toBeNull()
    expect(sessionStore.lastEndReason()).toBe('expired')
  })

  it('sends public requests without a token when signed out', async () => {
    await menuApi.list()
    expect(last().auth).toBeFalsy()
  })
})
