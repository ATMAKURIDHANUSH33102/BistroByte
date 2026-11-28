import type { Category, MenuItem } from '../types/api'

/** A cart line holds a snapshot of the menu item; the backend re-prices everything at checkout. */
export interface CartLine {
  menuItemId: number
  name: string
  category: Category
  unitPrice: number
  quantity: number
  available: boolean
  /** The item no longer exists on the menu (detected on revalidation). */
  missing: boolean
}

export const MAX_LINE_QUANTITY = 99

export type CartAction =
  | { type: 'add'; item: MenuItem; quantity: number }
  | { type: 'setQuantity'; menuItemId: number; quantity: number }
  | { type: 'remove'; menuItemId: number }
  | { type: 'clear' }
  | { type: 'sync'; items: MenuItem[]; complete: boolean }
  | { type: 'markMissing'; menuItemIds: number[] }

function clampQuantity(quantity: number): number {
  if (!Number.isFinite(quantity)) return 1
  return Math.min(MAX_LINE_QUANTITY, Math.max(1, Math.round(quantity)))
}

export function cartReducer(lines: CartLine[], action: CartAction): CartLine[] {
  switch (action.type) {
    case 'add': {
      const { item } = action
      if (!item.available) return lines
      const existing = lines.find((l) => l.menuItemId === item.id)
      if (existing) {
        return lines.map((l) =>
          l.menuItemId === item.id
            ? {
                ...l,
                name: item.name,
                unitPrice: item.price,
                available: item.available,
                missing: false,
                quantity: clampQuantity(l.quantity + action.quantity),
              }
            : l,
        )
      }
      return [
        ...lines,
        {
          menuItemId: item.id,
          name: item.name,
          category: item.category,
          unitPrice: item.price,
          quantity: clampQuantity(action.quantity),
          available: item.available,
          missing: false,
        },
      ]
    }
    case 'setQuantity':
      return lines.map((l) => (l.menuItemId === action.menuItemId ? { ...l, quantity: clampQuantity(action.quantity) } : l))
    case 'remove':
      return lines.filter((l) => l.menuItemId !== action.menuItemId)
    case 'clear':
      return []
    case 'sync': {
      const byId = new Map(action.items.map((item) => [item.id, item]))
      return lines.map((line) => {
        const fresh = byId.get(line.menuItemId)
        if (!fresh) return action.complete ? { ...line, missing: true, available: false } : line
        return {
          ...line,
          name: fresh.name,
          category: fresh.category,
          unitPrice: fresh.price,
          available: fresh.available,
          missing: false,
        }
      })
    }
    case 'markMissing':
      return lines.map((line) =>
        action.menuItemIds.includes(line.menuItemId) ? { ...line, missing: true, available: false } : line,
      )
  }
}

export function isCartLine(value: unknown): value is CartLine {
  if (value === null || typeof value !== 'object') return false
  const v = value as Record<string, unknown>
  return (
    typeof v.menuItemId === 'number' &&
    typeof v.name === 'string' &&
    typeof v.category === 'string' &&
    typeof v.unitPrice === 'number' &&
    typeof v.quantity === 'number' &&
    typeof v.available === 'boolean' &&
    typeof v.missing === 'boolean'
  )
}

/** Lines that would be rejected by the Order Service (sold out or deleted). */
export function blockedLines(lines: CartLine[]): CartLine[] {
  return lines.filter((l) => !l.available || l.missing)
}

/** Client-side estimate of orderable lines only — the backend computes the authoritative total. */
export function estimateTotal(lines: CartLine[]): number {
  return lines.reduce((sum, l) => (l.available && !l.missing ? sum + l.unitPrice * l.quantity : sum), 0)
}
