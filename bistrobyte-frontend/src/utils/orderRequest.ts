import type { ChefType, CreateOrderRequest, OrderChannel } from '../types/api'

export interface CheckoutLine {
  menuItemId: number
  quantity: number
}

export interface CheckoutDetails {
  channel: OrderChannel
  chefType?: ChefType | null
  loyaltyPointsToRedeem?: number | null
  tableNumber?: number | null
  deliveryAddress?: string | null
  specialInstructions?: string | null
}

/**
 * Builds the exact CreateOrderRequest the Order Service expects. Only the
 * channel-relevant field is sent (tableNumber for DINE_IN, deliveryAddress for
 * DELIVERY), blank optional strings are omitted, and nothing that the DTO does
 * not declare (prices, names, totals) is ever sent — the backend prices the order.
 */
export function buildCreateOrderRequest(lines: CheckoutLine[], details: CheckoutDetails): CreateOrderRequest {
  const request: CreateOrderRequest = {
    channel: details.channel,
    chefType: details.chefType ?? 'ANY',
    items: lines.map((line) => ({ menuItemId: line.menuItemId, quantity: line.quantity })),
  }

  if (details.channel === 'DINE_IN' && typeof details.tableNumber === 'number') {
    request.tableNumber = details.tableNumber
  }

  const address = details.deliveryAddress?.trim()
  if (details.channel === 'DELIVERY' && address) {
    request.deliveryAddress = address
  }

  const instructions = details.specialInstructions?.trim()
  if (instructions) {
    request.specialInstructions = instructions
  }

  if (typeof details.loyaltyPointsToRedeem === 'number' && details.loyaltyPointsToRedeem > 0) {
    request.loyaltyPointsToRedeem = Math.floor(details.loyaltyPointsToRedeem)
  }

  return request
}
