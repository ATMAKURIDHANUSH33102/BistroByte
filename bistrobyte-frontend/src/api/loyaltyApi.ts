import type { LoyaltyBalance, LoyaltyTransaction } from '../types/api'
import { http } from './client'

/** Loyalty endpoints, routed by the gateway via /api/loyalty/** (CUSTOMER only). */
export const loyaltyApi = {
  async getBalance(signal?: AbortSignal): Promise<LoyaltyBalance> {
    const { data } = await http.get<LoyaltyBalance>('/api/loyalty/me', { signal })
    return data
  },

  async getHistory(signal?: AbortSignal): Promise<LoyaltyTransaction[]> {
    const { data } = await http.get<LoyaltyTransaction[]>('/api/loyalty/history', { signal })
    return data
  },
}
