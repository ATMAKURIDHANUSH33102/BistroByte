import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { sessionStore, type SessionEndReason } from '../api/session'
import { useAuth } from '../context/AuthContext'
import { ROLE_HOME } from '../utils/redirect'
import AccessDeniedPage from '../pages/AccessDeniedPage'
import type { Role } from '../types/api'

export interface LoginRedirectState {
  from?: string
  reason?: SessionEndReason | null
}

/**
 * UX-level route guard. It decides which screens to offer; it is not a security
 * boundary — every protected request is authorised again by the backend.
 */
export function RequireRole({ roles, standalone = false }: { roles: readonly Role[]; standalone?: boolean }) {
  const { user } = useAuth()
  const location = useLocation()

  if (!user) {
    // Signing out on a protected page goes home; otherwise (expired session, direct visit) ask to sign in.
    if (sessionStore.endedRecently('logout')) return <Navigate to="/" replace />
    const state: LoginRedirectState = {
      from: `${location.pathname}${location.search}`,
      reason: sessionStore.lastEndReason(),
    }
    return <Navigate to="/login" replace state={state} />
  }

  if (!roles.includes(user.role)) {
    return <AccessDeniedPage requiredRoles={roles} standalone={standalone} />
  }

  return <Outlet />
}

/** Login/register are for signed-out visitors; signed-in users go to their home screen. */
export function GuestOnly() {
  const { user } = useAuth()
  if (user) return <Navigate to={ROLE_HOME[user.role]} replace />
  return <Outlet />
}
