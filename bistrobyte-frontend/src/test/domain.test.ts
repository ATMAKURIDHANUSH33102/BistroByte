import { describe, expect, it } from 'vitest'
import { navForRole } from '../app/navigation'
import { blockedLines, cartReducer, estimateTotal, MAX_LINE_QUANTITY, type CartLine } from '../context/cartReducer'
import type { MenuItem } from '../types/api'
import { photoKeyForDish } from '../utils/foodImages'
import { formatChefType, parseBackendDate } from '../utils/format'
import { decodeJwtPayload, getTokenExpiry } from '../utils/jwt'
import { toMenuItemRequest } from '../utils/menuRequest'
import { buildCreateOrderRequest } from '../utils/orderRequest'
import { actionLabel, isTerminalStatus, nextStatus, statusLabel } from '../utils/orderWorkflow'
import { safeRedirect } from '../utils/redirect'
import { parseTimelineEntry } from '../utils/timeline'

const item = (overrides: Partial<MenuItem> = {}): MenuItem => ({
  id: 1,
  name: 'Chicken Biryani',
  description: null,
  category: 'MAIN_COURSE',
  price: 280,
  available: true,
  preparationTime: 25,
  createdAt: null,
  updatedAt: null,
  ...overrides,
})

describe('buildCreateOrderRequest', () => {
  const lines = [{ menuItemId: 1, quantity: 2 }]

  it('sends tableNumber only for dine-in and defaults chefType to ANY', () => {
    expect(buildCreateOrderRequest(lines, { channel: 'DINE_IN', tableNumber: 5, deliveryAddress: '12 Road' })).toEqual({
      channel: 'DINE_IN',
      chefType: 'ANY',
      items: [{ menuItemId: 1, quantity: 2 }],
      tableNumber: 5,
    })
  })

  it('sends a trimmed deliveryAddress only for delivery', () => {
    expect(buildCreateOrderRequest(lines, { channel: 'DELIVERY', chefType: 'ITALIAN', tableNumber: 3, deliveryAddress: '  12 Road  ' })).toEqual({
      channel: 'DELIVERY',
      chefType: 'ITALIAN',
      items: [{ menuItemId: 1, quantity: 2 }],
      deliveryAddress: '12 Road',
    })
  })

  it('sends neither for takeaway and omits blank instructions', () => {
    const request = buildCreateOrderRequest(lines, { channel: 'TAKEAWAY', specialInstructions: '   ' })
    expect(request).toEqual({ channel: 'TAKEAWAY', chefType: 'ANY', items: [{ menuItemId: 1, quantity: 2 }] })
  })

  it('never includes prices or totals — the backend prices the order', () => {
    const request = buildCreateOrderRequest([{ menuItemId: 7, quantity: 1 }], { channel: 'TAKEAWAY', specialInstructions: 'No onion' })
    expect(Object.keys(request).sort()).toEqual(['channel', 'chefType', 'items', 'specialInstructions'])
    expect(Object.keys(request.items[0]!).sort()).toEqual(['menuItemId', 'quantity'])
  })

  it('formats chef preferences with ANY as the fallback', () => {
    expect(formatChefType('ITALIAN')).toBe('Italian Chef')
    expect(formatChefType(null)).toBe('Any Chef')
    expect(formatChefType(undefined)).toBe('Any Chef')
  })
})

describe('toMenuItemRequest', () => {
  it('builds the full MenuItemRequest PUT body with numeric price and prep time', () => {
    expect(
      toMenuItemRequest({ name: ' Chai ', description: '', category: 'BEVERAGE', price: '65.50', preparationTime: '5', available: false }),
    ).toEqual({ name: 'Chai', category: 'BEVERAGE', price: 65.5, available: false, preparationTime: 5 })
  })
})

describe('order workflow', () => {
  it('follows the channel-specific kitchen flow', () => {
    expect(nextStatus('DINE_IN', 'PLACED')).toBe('CONFIRMED')
    expect(nextStatus('DINE_IN', 'PREPARING')).toBe('READY_FOR_PICKUP')
    expect(nextStatus('DELIVERY', 'PREPARING')).toBe('OUT_FOR_DELIVERY')
    expect(nextStatus('TAKEAWAY', 'READY_FOR_PICKUP')).toBe('DELIVERED')
    expect(nextStatus('DELIVERY', 'DELIVERED')).toBeNull()
    expect(nextStatus('DINE_IN', 'CANCELLED')).toBeNull()
  })

  it('knows terminal states and channel-aware wording', () => {
    expect(isTerminalStatus('DELIVERED')).toBe(true)
    expect(isTerminalStatus('CANCELLED')).toBe(true)
    expect(isTerminalStatus('PREPARING')).toBe(false)
    expect(statusLabel('DELIVERED', 'DINE_IN')).toBe('Served')
    expect(statusLabel('DELIVERED', 'TAKEAWAY')).toBe('Collected')
    expect(actionLabel('DELIVERED', 'DELIVERY')).toBe('Mark delivered')
  })
})

describe('cart reducer', () => {
  it('ignores unavailable items and clamps quantities', () => {
    expect(cartReducer([], { type: 'add', item: item({ available: false }), quantity: 1 })).toEqual([])
    const lines = cartReducer([], { type: 'add', item: item(), quantity: 500 })
    expect(lines[0]?.quantity).toBe(MAX_LINE_QUANTITY)
    expect(cartReducer(lines, { type: 'setQuantity', menuItemId: 1, quantity: 0 })[0]?.quantity).toBe(1)
  })

  it('re-prices from the backend and flags items that vanished or sold out', () => {
    let lines: CartLine[] = cartReducer([], { type: 'add', item: item(), quantity: 2 })
    lines = cartReducer(lines, { type: 'add', item: item({ id: 2, name: 'Lassi', category: 'BEVERAGE', price: 90 }), quantity: 1 })
    lines = cartReducer(lines, { type: 'sync', items: [item({ price: 300, available: false })], complete: true })
    expect(lines.find((l) => l.menuItemId === 1)).toMatchObject({ unitPrice: 300, available: false, missing: false })
    expect(lines.find((l) => l.menuItemId === 2)).toMatchObject({ missing: true })
    expect(blockedLines(lines)).toHaveLength(2)
    expect(estimateTotal(lines)).toBe(0)
  })
})

describe('helpers', () => {
  it('reads (but never verifies) JWT claims', () => {
    const payload = btoa(JSON.stringify({ sub: 'alice', role: 'CUSTOMER', exp: 2_000_000_000 })).replace(/=+$/, '')
    const token = `eyJhbGciOiJIUzI1NiJ9.${payload}.signature`
    expect(decodeJwtPayload(token)).toMatchObject({ sub: 'alice', role: 'CUSTOMER' })
    expect(getTokenExpiry(token)).toBe(2_000_000_000_000)
    expect(decodeJwtPayload('not-a-token')).toBeNull()
  })

  it('parses LocalDateTime strings with microseconds as local time', () => {
    const date = parseBackendDate('2026-10-13T23:15:59.520599')
    expect(date?.getHours()).toBe(23)
    expect(date?.getMilliseconds()).toBe(520)
    expect(parseBackendDate('nonsense')).toBeNull()
  })

  it('parses tracking timeline entries', () => {
    expect(parseTimelineEntry('[PLACED at 23:15:59] Order successfully received by BistroByte')).toEqual({
      stage: 'PLACED',
      time: '23:15:59',
      text: 'Order successfully received by BistroByte',
    })
    expect(parseTimelineEntry('[CANCELLED] Order was cancelled.')).toEqual({ stage: 'CANCELLED', time: null, text: 'Order was cancelled.' })
    expect(parseTimelineEntry('free text')).toEqual({ stage: '', time: null, text: 'free text' })
  })

  it('only redirects to internal paths within the signed-in role', () => {
    expect(safeRedirect('/checkout', 'CUSTOMER')).toBe('/checkout')
    expect(safeRedirect('/admin/menu', 'CUSTOMER')).toBe('/home')
    expect(safeRedirect('//evil.example', 'ADMIN')).toBe('/admin')
    expect(safeRedirect('/kitchen/orders?status=PLACED', 'STAFF')).toBe('/kitchen/orders?status=PLACED')
    expect(safeRedirect(undefined, 'STAFF')).toBe('/kitchen')
  })

  it('exposes role-appropriate navigation only', () => {
    const paths = (role: Parameters<typeof navForRole>[0]) => navForRole(role).map((n) => n.to)
    expect(paths('CUSTOMER')).toEqual(['/home', '/menu', '/orders', '/track'])
    expect(paths('STAFF')).not.toContain('/admin')
    expect(paths('STAFF')).not.toContain('/admin/menu')
    expect(paths('ADMIN')).toEqual(expect.arrayContaining(['/admin', '/admin/menu', '/kitchen/orders', '/admin/users']))
  })

  it('matches dish photos by keyword with a category fallback', () => {
    expect(photoKeyForDish('Chicken Biryani', 'MAIN_COURSE')).toBe('biryani')
    expect(photoKeyForDish('Garlic Butter Naan', 'SIDE')).toBe('naanCurry')
    expect(photoKeyForDish('Steak frites', 'MAIN_COURSE')).toBe('curries')
    expect(photoKeyForDish('Mystery dish', 'DESSERT')).toBe('sundae')
  })
})
