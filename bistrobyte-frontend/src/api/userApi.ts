import type { UserResponse } from '../types/api'
import { http } from './client'

/** User Service lookup endpoints (authenticated). */
export const userApi = {
  /** GET /api/users/username/{username} — any authenticated user. */
  async getByUsername(username: string, signal?: AbortSignal): Promise<UserResponse> {
    const { data } = await http.get<UserResponse>(`/api/users/username/${encodeURIComponent(username)}`, { signal })
    return data
  },

  /** GET /api/users — ADMIN only. */
  async listAll(signal?: AbortSignal): Promise<UserResponse[]> {
    const { data } = await http.get<UserResponse[]>('/api/users', { signal })
    return data
  },
}
