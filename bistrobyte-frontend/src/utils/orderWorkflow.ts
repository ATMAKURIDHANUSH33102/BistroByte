import type { OrderChannel, OrderStatus } from '../types/api'

/**
 * Kitchen workflow per channel.
 *
 * The Order Service accepts ANY status in PATCH /api/orders/{id}/status (it does
 * not validate transitions). The UI therefore offers only the natural next step
 * for each channel, mirroring the stages the backend's tracking timeline
 * describes (delivery orders go PREPARING → OUT_FOR_DELIVERY, the others
 * PREPARING → READY_FOR_PICKUP).
 */
export const CHANNEL_WORKFLOW: Record<OrderChannel, readonly OrderStatus[]> = {
  DINE_IN: ['PLACED', 'CONFIRMED', 'PREPARING', 'READY_FOR_PICKUP', 'DELIVERED'],
  TAKEAWAY: ['PLACED', 'CONFIRMED', 'PREPARING', 'READY_FOR_PICKUP', 'DELIVERED'],
  DELIVERY: ['PLACED', 'CONFIRMED', 'PREPARING', 'OUT_FOR_DELIVERY', 'DELIVERED'],
}

export const TERMINAL_STATUSES: readonly OrderStatus[] = ['DELIVERED', 'CANCELLED']

export function isTerminalStatus(status: OrderStatus): boolean {
  return TERMINAL_STATUSES.includes(status)
}

export function isActiveStatus(status: OrderStatus): boolean {
  return !isTerminalStatus(status)
}

/** The next status in the channel's workflow, or null when there is none. */
export function nextStatus(channel: OrderChannel, status: OrderStatus): OrderStatus | null {
  const flow = CHANNEL_WORKFLOW[channel]
  const index = flow.indexOf(status)
  if (index === -1 || index === flow.length - 1) return null
  return flow[index + 1] ?? null
}

/** Position of the status in the channel workflow (-1 for CANCELLED or off-workflow statuses). */
export function workflowIndex(channel: OrderChannel, status: OrderStatus): number {
  return CHANNEL_WORKFLOW[channel].indexOf(status)
}

const STATUS_LABELS: Record<OrderStatus, string> = {
  PLACED: 'Placed',
  CONFIRMED: 'Confirmed',
  PREPARING: 'Preparing',
  READY_FOR_PICKUP: 'Ready for pickup',
  OUT_FOR_DELIVERY: 'Out for delivery',
  DELIVERED: 'Delivered',
  CANCELLED: 'Cancelled',
}

/** Channel-aware wording: a dine-in "DELIVERED" order has been served, a takeaway one collected. */
export function statusLabel(status: OrderStatus, channel?: OrderChannel): string {
  if (channel === 'DINE_IN') {
    if (status === 'READY_FOR_PICKUP') return 'Ready to serve'
    if (status === 'DELIVERED') return 'Served'
  }
  if (channel === 'TAKEAWAY' && status === 'DELIVERED') return 'Collected'
  return STATUS_LABELS[status]
}

/** Button copy for moving an order to `target`. */
export function actionLabel(target: OrderStatus, channel: OrderChannel): string {
  switch (target) {
    case 'CONFIRMED':
      return 'Confirm order'
    case 'PREPARING':
      return 'Start preparing'
    case 'READY_FOR_PICKUP':
      return channel === 'DINE_IN' ? 'Mark ready to serve' : 'Mark ready for pickup'
    case 'OUT_FOR_DELIVERY':
      return 'Send out for delivery'
    case 'DELIVERED':
      return channel === 'DINE_IN' ? 'Mark served' : channel === 'TAKEAWAY' ? 'Mark collected' : 'Mark delivered'
    case 'CANCELLED':
      return 'Cancel order'
    case 'PLACED':
      return 'Mark placed'
  }
}
