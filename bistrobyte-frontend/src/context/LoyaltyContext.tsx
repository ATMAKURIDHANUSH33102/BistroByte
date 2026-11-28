import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react'
import { loyaltyApi } from '../api/loyaltyApi'
import type { LoyaltyBalance } from '../types/api'
import { useAuth } from './AuthContext'

interface LoyaltyContextValue {
  balance: LoyaltyBalance | null
  loading: boolean
  refresh: () => void
}

const LoyaltyContext = createContext<LoyaltyContextValue | null>(null)

export function LoyaltyProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth()
  const isCustomer = user?.role === 'CUSTOMER'
  const [balance, setBalance] = useState<LoyaltyBalance | null>(null)
  const [loading, setLoading] = useState(false)
  const [nonce, setNonce] = useState(0)

  const refresh = useCallback(() => {
    setNonce((n) => n + 1)
  }, [])

  useEffect(() => {
    if (!isCustomer) {
      setBalance(null)
      setLoading(false)
      return
    }
    const controller = new AbortController()
    setLoading(true)
    loyaltyApi
      .getBalance(controller.signal)
      .then((data) => {
        if (!controller.signal.aborted) setBalance(data)
      })
      .catch(() => {
        // Keep header resilient if loyalty service is temporarily unreachable.
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false)
      })
    return () => controller.abort()
  }, [isCustomer, user?.username, nonce])

  return <LoyaltyContext.Provider value={{ balance, loading, refresh }}>{children}</LoyaltyContext.Provider>
}

export function useLoyalty(): LoyaltyContextValue {
  const ctx = useContext(LoyaltyContext)
  if (!ctx) throw new Error('useLoyalty must be used inside LoyaltyProvider')
  return ctx
}
