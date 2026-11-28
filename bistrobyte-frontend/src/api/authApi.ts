import type { AuthResponse, LoginRequest, RegisterRequest, UserResponse } from '../types/api'
import { http } from './client'

/** User Service authentication endpoints (public, routed by the gateway via /api/users/**). */
export const authApi = {
  /** POST /api/users/login → { token, username, role } */
  async login(body: LoginRequest): Promise<AuthResponse> {
    const { data } = await http.post<AuthResponse>('/api/users/login', body, { skipAuth: true })
    return data
  },

  /**
   * POST /api/users/register → UserResponse (201). Returns no token: the user must sign in.
   * The backend DTO also accepts `role`; the frontend never sends it, so new accounts get
   * the backend default (CUSTOMER).
   */
  async register(body: RegisterRequest): Promise<UserResponse> {
    const payload: RegisterRequest = { username: body.username, email: body.email, password: body.password }
    const { data } = await http.post<UserResponse>('/api/users/register', payload, { skipAuth: true })
    return data
  },
}
