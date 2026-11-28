import { useCallback, useState } from 'react'
import { isApiError } from '../api/errors'
import { orderApi } from '../api/orderApi'
import { useToast } from '../context/ToastContext'
import type { Order, OrderStatus } from '../types/api'
import { statusLabel } from '../utils/orderWorkflow'

export type PendingAction = { orderId: number; kind: 'status' | 'cancel' } | null

/**
 * Staff/admin order mutations. The UI only changes after the Order Service
 * confirms: the returned order is handed to `onConfirmed`, then the caller
 * re-fetches its list. Failures (e.g. 403 for a non-staff token) surface as toasts.
 */
export function useOrderMutations(onConfirmed: (order: Order) => void) {
  const { notify } = useToast()
  const [pending, setPending] = useState<PendingAction>(null)

  const updateStatus = useCallback(
    async (order: Order, status: OrderStatus): Promise<boolean> => {
      setPending({ orderId: order.id, kind: 'status' })
      try {
        const updated = await orderApi.updateStatus(order.id, status)
        onConfirmed(updated)
        notify({
          tone: 'success',
          title: `Order #${updated.id} → ${statusLabel(updated.status, updated.channel)}`,
          description: `Confirmed by the order service for ${updated.orderNumber}.`,
        })
        return true
      } catch (error) {
        notify({
          tone: 'error',
          title: `Couldn't update order #${order.id}`,
          description: isApiError(error) ? error.message : 'Please try again.',
        })
        return false
      } finally {
        setPending(null)
      }
    },
    [notify, onConfirmed],
  )

  const cancel = useCallback(
    async (order: Order): Promise<boolean> => {
      setPending({ orderId: order.id, kind: 'cancel' })
      try {
        const updated = await orderApi.cancel(order.id)
        onConfirmed(updated)
        notify({ tone: 'success', title: `Order #${updated.id} cancelled`, description: updated.orderNumber })
        return true
      } catch (error) {
        notify({
          tone: 'error',
          title: `Couldn't cancel order #${order.id}`,
          description: isApiError(error) ? error.message : 'Please try again.',
        })
        return false
      } finally {
        setPending(null)
      }
    },
    [notify, onConfirmed],
  )

  return { pending, updateStatus, cancel }
}
