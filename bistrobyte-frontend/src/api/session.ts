import { ROLES, type Role } from '../types/api'

/**
 * The authenticated session for this browser tab.
 *
 * Stored in sessionStorage (not localStorage): it is cleared when the tab closes,
 * and each tab keeps its own session — so a demo can run the customer view in one
 * tab and the kitchen view in another without one login replacing the other.
 */
export interface Session {
  token: string
  username: string
  role: Role
  /** Epoch ms from the token's `exp` claim, if present. */
  expiresAt: number | null
}

/** logout = signed out; expired = token expired/rejected; switch = signing in again as someone else. */
export type SessionEndReason = 'logout' | 'expired' | 'switch'

const STORAGE_KEY = 'bistrobyte.session'

export function isRole(value: unknown): value is Role {
  return typeof value === 'string' && (ROLES as readonly string[]).includes(value)
}

function isSession(value: unknown): value is Session {
  if (value === null || typeof value !== 'object') return false
  const v = value as Record<string, unknown>
  return (
    typeof v.token === 'string' &&
    v.token.length > 0 &&
    typeof v.username === 'string' &&
    isRole(v.role) &&
    (v.expiresAt === null || typeof v.expiresAt === 'number')
  )
}

export function isSessionExpired(session: Session, now = Date.now()): boolean {
  return session.expiresAt !== null && session.expiresAt <= now
}

function readStorage(): Session | null {
  try {
    const raw = sessionStorage.getItem(STORAGE_KEY)
    if (!raw) return null
    const parsed: unknown = JSON.parse(raw)
    if (!isSession(parsed) || isSessionExpired(parsed)) {
      sessionStorage.removeItem(STORAGE_KEY)
      return null
    }
    return parsed
  } catch {
    return null
  }
}

function writeStorage(session: Session | null) {
  try {
    if (session) sessionStorage.setItem(STORAGE_KEY, JSON.stringify(session))
    else sessionStorage.removeItem(STORAGE_KEY)
  } catch {
    // Storage can be unavailable (private mode, blocked site data); the in-memory session still works.
  }
}

let current: Session | null = readStorage()
let lastEndReason: SessionEndReason | null = null
let endedAt = 0
const listeners = new Set<() => void>()

function emit() {
  listeners.forEach((listener) => listener())
}

export const sessionStore = {
  get(): Session | null {
    return current
  },
  set(session: Session) {
    current = session
    lastEndReason = null
    writeStorage(session)
    emit()
  },
  clear(reason: SessionEndReason) {
    if (!current) return
    current = null
    lastEndReason = reason
    endedAt = Date.now()
    writeStorage(null)
    emit()
  },
  /** Why the most recent session ended (read once, e.g. by the login page). */
  lastEndReason(): SessionEndReason | null {
    return lastEndReason
  },
  /** True if the session ended for `reason` within the last `withinMs` (e.g. a sign-out click in progress). */
  endedRecently(reason: SessionEndReason, withinMs = 2_000): boolean {
    return lastEndReason === reason && Date.now() - endedAt < withinMs
  },
  subscribe(listener: () => void): () => void {
    listeners.add(listener)
    return () => listeners.delete(listener)
  },
}
