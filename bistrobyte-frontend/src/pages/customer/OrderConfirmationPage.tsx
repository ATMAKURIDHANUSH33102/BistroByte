import { CheckCircle2, ClipboardList, MapPinned } from 'lucide-react'
import { useLocation, useParams } from 'react-router-dom'
import { orderApi } from '../../api/orderApi'
import { OrderFulfilment, OrderItemsList } from '../../components/OrderParts'
import { ChannelBadge, ChefBadge, StatusBadge } from '../../components/ui/Badge'
import { ButtonLink } from '../../components/ui/Button'
import { ErrorState, Skeleton } from '../../components/ui/Feedback'
import { useApiQuery } from '../../hooks/useApiQuery'
import { useDocumentTitle } from '../../hooks/useDocumentTitle'
import type { Order } from '../../types/api'
import { formatDateTime } from '../../utils/format'
import { INVALID_ORDER_LINK, parseOrderId } from '../../utils/params'

/**
 * Shown right after POST /api/orders succeeds. Everything here comes from the
 * Order Service response (passed in navigation state) — or, after a reload, from
 * GET /api/orders/{id}. Nothing is computed in the browser.
 */
export default function OrderConfirmationPage() {
  useDocumentTitle('Order placed')
  const { orderId } = useParams()
  const id = parseOrderId(orderId)
  const location = useLocation()
  const fromCheckout = (location.state as { order?: Order } | null)?.order
  const initial = fromCheckout && fromCheckout.id === id ? fromCheckout : undefined

  const query = useApiQuery((signal) => orderApi.get(id!, signal), [id], { enabled: !initial && id !== null })
  const order = initial ?? query.data

  return (
    <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6 lg:py-16">
      {id === null ? (
        <ErrorState error={INVALID_ORDER_LINK} title="Order not found" />
      ) : !order ? (
        query.error ? (
          <ErrorState error={query.error} onRetry={query.reload} />
        ) : (
          <div className="space-y-4">
            <Skeleton className="h-40 rounded-3xl" />
            <Skeleton className="h-64 rounded-3xl" />
          </div>
        )
      ) : (
        <div className="animate-rise">
          <div className="text-center">
            <span className="mx-auto flex size-16 items-center justify-center rounded-full bg-basil-50 text-basil-600 ring-8 ring-basil-50/60">
              <CheckCircle2 className="size-8" aria-hidden="true" />
            </span>
            <p className="eyebrow mt-6">Order received</p>
            <h1 className="mt-2 font-display text-4xl font-semibold tracking-tight text-ink-900 sm:text-5xl">Thank you — it's with the kitchen</h1>
            <p className="mt-3 text-ink-500">Keep your order number handy. You can follow every stage from the tracking page.</p>
          </div>

          <section aria-label="Order details" className="mt-10 rounded-3xl border border-cream-300/80 bg-cream-50 p-6 shadow-card sm:p-8">
            <dl className="grid grid-cols-1 gap-5 sm:grid-cols-2">
              <div>
                <dt className="text-xs font-bold tracking-wide text-ink-500 uppercase">Order number</dt>
                <dd className="mt-1 font-mono text-lg font-bold break-all text-ink-900">{order.orderNumber}</dd>
              </div>
              <div>
                <dt className="text-xs font-bold tracking-wide text-ink-500 uppercase">Order ID</dt>
                <dd className="mt-1 text-lg font-bold text-ink-900">#{order.id}</dd>
              </div>
              <div>
                <dt className="text-xs font-bold tracking-wide text-ink-500 uppercase">Channel</dt>
                <dd className="mt-1.5">
                  <ChannelBadge channel={order.channel} />
                </dd>
              </div>
              <div>
                <dt className="text-xs font-bold tracking-wide text-ink-500 uppercase">Status</dt>
                <dd className="mt-1.5">
                  <StatusBadge status={order.status} channel={order.channel} />
                </dd>
              </div>
              <div>
                <dt className="text-xs font-bold tracking-wide text-ink-500 uppercase">Chef preference</dt>
                <dd className="mt-1.5">
                  <ChefBadge chefType={order.chefType} />
                </dd>
              </div>
              <div>
                <dt className="text-xs font-bold tracking-wide text-ink-500 uppercase">Placed</dt>
                <dd className="mt-1 text-sm font-semibold text-ink-800">{formatDateTime(order.createdAt)}</dd>
              </div>
            </dl>

            <div className="mt-6 border-t border-cream-200 pt-6">
              <OrderFulfilment order={order} />
            </div>

            <div className="mt-6">
              <h2 className="text-sm font-bold text-ink-800">Items</h2>
              <OrderItemsList order={order} />
            </div>
          </section>

          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <ButtonLink to={`/track/${order.id}`} size="lg" icon={<MapPinned className="size-4.5" aria-hidden="true" />}>
              Track this order
            </ButtonLink>
            <ButtonLink to="/orders" size="lg" variant="secondary" icon={<ClipboardList className="size-4.5" aria-hidden="true" />}>
              All my orders
            </ButtonLink>
          </div>
        </div>
      )}
    </div>
  )
}
