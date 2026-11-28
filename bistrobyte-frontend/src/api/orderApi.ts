import type { CreateOrderRequest, Order, OrderQuery, OrderStatus, OrderTracking } from '../types/api'
import { http } from './client'

/**
 * Order Service endpoints, routed by the gateway via /api/orders/**.
 * Ownership is enforced by the backend: a CUSTOMER only ever receives their own orders.
 */
export const orderApi = {
  /** POST /api/orders — CUSTOMER or ADMIN. The response carries the authoritative total and status. */
  async create(body: CreateOrderRequest): Promise<Order> {
    const { data } = await http.post<Order>('/api/orders', body)
    return data
  },

  /** GET /api/orders?status=&channel= — customers get their own orders; staff/admin get all. */
  async list(query: OrderQuery = {}, signal?: AbortSignal): Promise<Order[]> {
    const params: Record<string, string> = {}
    if (query.status) params.status = query.status
    if (query.channel) params.channel = query.channel
    const { data } = await http.get<Order[]>('/api/orders', { params, signal })
    return data
  },

  /** GET /api/orders/{id} — owner, STAFF or ADMIN. */
  async get(id: number, signal?: AbortSignal): Promise<Order> {
    const { data } = await http.get<Order>(`/api/orders/${id}`, { signal })
    return data
  },

  /** GET /api/orders/number/{orderNumber} — owner, STAFF or ADMIN. */
  async getByNumber(orderNumber: string, signal?: AbortSignal): Promise<Order> {
    const { data } = await http.get<Order>(`/api/orders/number/${encodeURIComponent(orderNumber)}`, { signal })
    return data
  },

  /** GET /api/orders/{id}/track — owner, STAFF or ADMIN. */
  async track(id: number, signal?: AbortSignal): Promise<OrderTracking> {
    const { data } = await http.get<OrderTracking>(`/api/orders/${id}/track`, { signal })
    return data
  },

  /** PATCH /api/orders/{id}/status — STAFF or ADMIN. */
  async updateStatus(id: number, status: OrderStatus): Promise<Order> {
    const { data } = await http.patch<Order>(`/api/orders/${id}/status`, { status })
    return data
  },

  /** PATCH /api/orders/{id}/cancel — customers: own orders while PLACED; staff/admin: any order. */
  async cancel(id: number): Promise<Order> {
    const { data } = await http.patch<Order>(`/api/orders/${id}/cancel`)
    return data
  },
}
