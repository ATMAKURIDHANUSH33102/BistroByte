import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useSyncExternalStore, type ReactNode } from 'react'
import { authApi } from '../api/authApi'
import { ApiError } from '../api/errors'
import { isRole, sessionStore, type Session } from '../api/session'
import type { LoginRequest, Role } from '../types/api'
import { getTokenExpiry } from '../utils/jwt'

import { useToast } from './ToastContext'

export interface AuthUser {
  username: string
  role: Role
}

interface AuthContextValue {
  user: AuthUser | null
  isAuthenticated: boolean
  login: (credentials: LoginRequest) => Promise<AuthUser>
  /** 'switch' sends the user to sign-in (with a return path) instead of the home page. */
  logout: (reason?: 'logout' | 'switch') => void
}

const AuthContext = createContext<AuthContextValue | null>(null)

export function AuthProvider({ children }: { children: ReactNode }) {
  const session = useSyncExternalStore(sessionStore.subscribe, sessionStore.get, sessionStore.get)
  const { notify } = useToast()
  const previous = useRef<Session | null>(session)

  // Tell the user when the backend (or the token's exp claim) ended their session.
  useEffect(() => {
    if (previous.current && !session && sessionStore.lastEndReason() === 'expired') {
      notify({ tone: 'warning', title: 'Session expired', description: 'Please sign in again to continue.' })
    }
    previous.current = session
  }, [session, notify])

  // Proactively end the session at the token's expiry instant.
  useEffect(() => {
    if (!session?.expiresAt) return
    const remaining = session.expiresAt - Date.now()
    if (remaining > 2_147_483_647) return // beyond setTimeout's range; checked again per request
    const id = window.setTimeout(() => sessionStore.clear('expired'), Math.max(0, remaining))
    return () => window.clearTimeout(id)
  }, [session])

  const login = useCallback(async (credentials: LoginRequest): Promise<AuthUser> => {
    const response = await authApi.login(credentials)
    if (!response.token || !isRole(response.role) || !response.username) {
      throw new ApiError({ kind: 'unknown', message: 'The sign-in response from the server was not recognised.' })
    }
    sessionStore.set({
      token: response.token,
      username: response.username,
      role: response.role,
      expiresAt: getTokenExpiry(response.token),
    })
    return { username: response.username, role: response.role }
  }, [])

  const logout = useCallback((reason: 'logout' | 'switch' = 'logout') => sessionStore.clear(reason), [])

  const value = useMemo<AuthContextValue>(
    () => ({
      user: session ? { username: session.username, role: session.role } : null,
      isAuthenticated: session !== null,
      login,
      logout,
    }),
    [session, login, logout],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext)
  if (!context) throw new Error('useAuth must be used inside <AuthProvider>')
  return context
}
