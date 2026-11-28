import { ArrowLeft, Ban, MapPinned, RefreshCw } from 'lucide-react'
import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { isApiError } from '../../api/errors'
import { orderApi } from '../../api/orderApi'
import { OrderFulfilment, OrderItemsList } from '../../components/OrderParts'
import { ChannelBadge, ChefBadge, StatusBadge } from '../../components/ui/Badge'
import { Button, ButtonLink } from '../../components/ui/Button'
import { ErrorState, Skeleton } from '../../components/ui/Feedback'
import { ConfirmDialog } from '../../components/ui/Modal'
import { useToast } from '../../context/ToastContext'
import { useApiQuery } from '../../hooks/useApiQuery'
import { useDocumentTitle } from '../../hooks/useDocumentTitle'
import { formatDateTime } from '../../utils/format'
import { INVALID_ORDER_LINK, parseOrderId } from '../../utils/params'

export default function OrderDetailPage() {
  const { orderId } = useParams()
  const id = parseOrderId(orderId)
  const { notify } = useToast()
  const [confirmCancel, setConfirmCancel] = useState(false)
  const [cancelling, setCancelling] = useState(false)

  // The Order Service returns 403 if this order belongs to another customer.
  const order = useApiQuery((signal) => orderApi.get(id!, signal), [id], { enabled: id !== null })
  useDocumentTitle(order.data ? `Order ${order.data.orderNumber}` : 'Order details')

  const handleCancel = async () => {
    if (!order.data) return
    setCancelling(true)
    try {
      const updated = await orderApi.cancel(order.data.id)
      order.setData(() => updated)
      notify({ tone: 'success', title: 'Order cancelled', description: `${updated.orderNumber} has been cancelled.` })
      setConfirmCancel(false)
    } catch (error) {
      notify({ tone: 'error', title: "The order couldn't be cancelled", description: isApiError(error) ? error.message : undefined })
      setConfirmCancel(false)
      order.reload()
    } finally {
      setCancelling(false)
    }
  }

  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6 lg:py-14">
      <Link to="/orders" className="inline-flex items-center gap-1.5 text-sm font-semibold text-ink-600 hover:text-ink-900">
        <ArrowLeft className="size-4" aria-hidden="true" />
        All orders
      </Link>

      <div className="mt-6">
        {id === null ? (
          <ErrorState error={INVALID_ORDER_LINK} title="Order not found" />
        ) : order.loading ? (
          <div className="space-y-4">
            <Skeleton className="h-32 rounded-3xl" />
            <Skeleton className="h-72 rounded-3xl" />
          </div>
        ) : order.error && !order.data ? (
          <ErrorState
            error={order.error}
            onRetry={order.reload}
            title={order.error.kind === 'forbidden' ? "This order isn't on your account" : order.error.kind === 'not-found' ? 'Order not found' : undefined}
          />
        ) : order.data ? (
          <div className="animate-fade">
            <div className="flex flex-col gap-5 sm:flex-row sm:items-start sm:justify-between">
              <div className="min-w-0">
                <p className="eyebrow">Order #{order.data.id}</p>
                <h1 className="mt-1 font-mono text-2xl font-bold break-all text-ink-900 sm:text-3xl">{order.data.orderNumber}</h1>
                <p className="mt-2 text-sm text-ink-500">
                  Placed {formatDateTime(order.data.createdAt)}
                  {order.data.updatedAt && ` · Last updated ${formatDateTime(order.data.updatedAt)}`}
                </p>
                <div className="mt-3 flex flex-wrap gap-2">
                  <ChannelBadge channel={order.data.channel} />
                  <StatusBadge status={order.data.status} channel={order.data.channel} />
                  <ChefBadge chefType={order.data.chefType} />
                </div>
              </div>
              <div className="flex shrink-0 flex-wrap gap-2">
                <Button variant="secondary" size="sm" onClick={order.reload} loading={order.refreshing} icon={<RefreshCw className="size-4" aria-hidden="true" />}>
                  Refresh
                </Button>
                <ButtonLink to={`/track/${order.data.id}`} size="sm" icon={<MapPinned className="size-4" aria-hidden="true" />}>
                  Track
                </ButtonLink>
              </div>
            </div>

            <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
              <section aria-labelledby="items-title" className="rounded-3xl border border-cream-300/80 bg-cream-50 p-6 shadow-card">
                <h2 id="items-title" className="font-display text-xl font-semibold text-ink-900">
                  Items
                </h2>
                <OrderItemsList order={order.data} />
              </section>
              <section aria-labelledby="fulfilment-title" className="space-y-6 rounded-3xl border border-cream-300/80 bg-cream-50 p-6 shadow-card">
                <div>
                  <h2 id="fulfilment-title" className="font-display text-xl font-semibold text-ink-900">
                    Fulfilment
                  </h2>
                  <div className="mt-4">
                    <OrderFulfilment order={order.data} />
                  </div>
                  {order.data.channel === 'TAKEAWAY' && (
                    <p className="mt-2 text-sm text-ink-600">Collect from the counter when it's ready for pickup.</p>
                  )}
                </div>
                {order.data.status === 'PLACED' && (
                  <div className="border-t border-cream-200 pt-5">
                    <p className="text-sm text-ink-600">Changed your mind? You can cancel while the kitchen hasn't confirmed your order yet.</p>
                    <Button
                      variant="secondary"
                      size="sm"
                      className="mt-3 text-chili-700"
                      onClick={() => setConfirmCancel(true)}
                      icon={<Ban className="size-4" aria-hidden="true" />}
                    >
                      Cancel order
                    </Button>
                  </div>
                )}
              </section>
            </div>
          </div>
        ) : null}
      </div>

      <ConfirmDialog
        open={confirmCancel}
        title="Cancel this order?"
        description={
          <>
            Order <strong className="font-mono">{order.data?.orderNumber}</strong> will be cancelled and the kitchen won't prepare it.
          </>
        }
        confirmLabel="Cancel order"
        loading={cancelling}
        onConfirm={handleCancel}
        onClose={() => setConfirmCancel(false)}
      />
    </div>
  )
}
