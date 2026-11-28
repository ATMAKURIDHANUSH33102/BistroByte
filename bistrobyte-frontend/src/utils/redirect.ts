import type { Role } from '../types/api'

/** Where each role lands after signing in. */
export const ROLE_HOME: Record<Role, string> = {
  CUSTOMER: '/home',
  STAFF: '/kitchen',
  ADMIN: '/admin',
}

const ROLE_AREAS: Record<Role, string[]> = {
  CUSTOMER: ['/home', '/menu', '/cart', '/checkout', '/orders', '/track', '/profile'],
  STAFF: ['/kitchen', '/menu'],
  ADMIN: ['/admin', '/kitchen', '/menu'],
}

/** After sign-in, only return to an internal path that belongs to the signed-in role. */
export function safeRedirect(from: string | undefined | null, role: Role): string {
  if (!from || !from.startsWith('/') || from.startsWith('//')) return ROLE_HOME[role]
  const path = from.split(/[?#]/)[0] ?? ''
  return ROLE_AREAS[role].some((area) => path === area || path.startsWith(`${area}/`)) ? from : ROLE_HOME[role]
}
