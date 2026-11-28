import type { MenuItem, MenuItemRequest, MenuQuery } from '../types/api'
import { http } from './client'

/** Menu Service endpoints, routed by the gateway via /api/menu/**. */
export const menuApi = {
  /** GET /api/menu?available=&category= — public. */
  async list(query: MenuQuery = {}, signal?: AbortSignal): Promise<MenuItem[]> {
    const params: Record<string, string> = {}
    if (query.available !== undefined) params.available = String(query.available)
    if (query.category) params.category = query.category
    const { data } = await http.get<MenuItem[]>('/api/menu', { params, signal })
    return data
  },

  /** GET /api/menu/{id} — public. */
  async get(id: number, signal?: AbortSignal): Promise<MenuItem> {
    const { data } = await http.get<MenuItem>(`/api/menu/${id}`, { signal })
    return data
  },

  /** POST /api/menu — ADMIN. */
  async create(body: MenuItemRequest): Promise<MenuItem> {
    const { data } = await http.post<MenuItem>('/api/menu', body)
    return data
  },

  /** PUT /api/menu/{id} — ADMIN. Replaces every field, so send the complete item. */
  async update(id: number, body: MenuItemRequest): Promise<MenuItem> {
    const { data } = await http.put<MenuItem>(`/api/menu/${id}`, body)
    return data
  },

  /** PATCH /api/menu/{id}/availability — ADMIN or STAFF. */
  async setAvailability(id: number, available: boolean): Promise<MenuItem> {
    const { data } = await http.patch<MenuItem>(`/api/menu/${id}/availability`, { available })
    return data
  },

  /** DELETE /api/menu/{id} — ADMIN. Responds 204. */
  async remove(id: number): Promise<void> {
    await http.delete(`/api/menu/${id}`)
  },
}
