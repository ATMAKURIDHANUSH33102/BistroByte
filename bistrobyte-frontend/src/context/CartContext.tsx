import { createContext, useCallback, useContext, useEffect, useMemo, useReducer, useRef, type ReactNode } from 'react'
import type { MenuItem } from '../types/api'
import { useAuth } from './AuthContext'
import { blockedLines, cartReducer, estimateTotal, isCartLine, type CartLine } from './cartReducer'

interface CartContextValue {
  lines: CartLine[]
  itemCount: number
  estimatedTotal: number
  blocked: CartLine[]
  quantityOf: (menuItemId: number) => number
  add: (item: MenuItem, quantity?: number) => void
  setQuantity: (menuItemId: number, quantity: number) => void
  remove: (menuItemId: number) => void
  clear: () => void
  /** Refresh prices/availability from backend menu data. `complete` = the list is the full menu. */
  sync: (items: MenuItem[], complete: boolean) => void
  /** Flag items the Menu Service no longer knows about. */
  markMissing: (menuItemIds: number[]) => void
}

const CartContext = createContext<CartContextValue | null>(null)
const STORAGE_KEY = 'bistrobyte.cart'

function loadCart(): CartLine[] {
  try {
    const raw = sessionStorage.getItem(STORAGE_KEY)
    const parsed: unknown = raw ? JSON.parse(raw) : []
    return Array.isArray(parsed) ? parsed.filter(isCartLine) : []
  } catch {
    return []
  }
}

export function CartProvider({ children }: { children: ReactNode }) {
  const [lines, dispatch] = useReducer(cartReducer, undefined, loadCart)
  const { user } = useAuth()
  const hadUser = useRef(user !== null)

  useEffect(() => {
    try {
      sessionStorage.setItem(STORAGE_KEY, JSON.stringify(lines))
    } catch {
      // Storage unavailable — the cart still works for this page view.
    }
  }, [lines])

  // Signing out empties the cart so the next person on this device starts fresh.
  useEffect(() => {
    if (hadUser.current && !user) dispatch({ type: 'clear' })
    hadUser.current = user !== null
  }, [user])

  const add = useCallback((item: MenuItem, quantity = 1) => dispatch({ type: 'add', item, quantity }), [])
  const setQuantity = useCallback(
    (menuItemId: number, quantity: number) => dispatch({ type: 'setQuantity', menuItemId, quantity }),
    [],
  )
  const remove = useCallback((menuItemId: number) => dispatch({ type: 'remove', menuItemId }), [])
  const clear = useCallback(() => dispatch({ type: 'clear' }), [])
  const sync = useCallback((items: MenuItem[], complete: boolean) => dispatch({ type: 'sync', items, complete }), [])
  const markMissing = useCallback((menuItemIds: number[]) => dispatch({ type: 'markMissing', menuItemIds }), [])

  const value = useMemo<CartContextValue>(
    () => ({
      lines,
      itemCount: lines.reduce((n, l) => n + l.quantity, 0),
      estimatedTotal: estimateTotal(lines),
      blocked: blockedLines(lines),
      quantityOf: (id) => lines.find((l) => l.menuItemId === id)?.quantity ?? 0,
      add,
      setQuantity,
      remove,
      clear,
      sync,
      markMissing,
    }),
    [lines, add, setQuantity, remove, clear, sync, markMissing],
  )

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>
}

// eslint-disable-next-line react-refresh/only-export-components
export function useCart(): CartContextValue {
  const context = useContext(CartContext)
  if (!context) throw new Error('useCart must be used inside <CartProvider>')
  return context
}
