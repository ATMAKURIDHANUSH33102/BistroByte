import { ClipboardList, RefreshCw, SearchX } from 'lucide-react'
import { useMemo } from 'react'
import { useSearchParams } from 'react-router-dom'
import { orderApi } from '../../api/orderApi'
import { OrderHistoryCard } from '../../components/OrderParts'
import { PageHeader } from '../../components/ui/Brand'
import { Button, ButtonLink } from '../../components/ui/Button'
import { EmptyState, ErrorState, InlineAlert, Skeleton } from '../../components/ui/Feedback'
import { SelectField } from '../../components/ui/Field'
import { useApiQuery } from '../../hooks/useApiQuery'
import { useDocumentTitle } from '../../hooks/useDocumentTitle'
import { ORDER_CHANNELS, ORDER_STATUSES, type OrderChannel, type OrderStatus } from '../../types/api'
import { CHANNEL_LABELS, cn, pluralize } from '../../utils/format'
import { statusLabel } from '../../utils/orderWorkflow'
import { sortNewestFirst } from '../../utils/orders'

export default function OrdersPage() {
  useDocumentTitle('My orders')
  const [params, setParams] = useSearchParams()
  const status = (ORDER_STATUSES as readonly string[]).includes(params.get('status') ?? '') ? (params.get('status') as OrderStatus) : undefined
  const channel = (ORDER_CHANNELS as readonly string[]).includes(params.get('channel') ?? '')
    ? (params.get('channel') as OrderChannel)
    : undefined

  // The Order Service only ever returns the signed-in customer's own orders, filtered server-side.
  const orders = useApiQuery((signal) => orderApi.list({ status, channel }, signal), [status, channel])
  const sorted = useMemo(() => sortNewestFirst(orders.data ?? []), [orders.data])
  const filtered = status !== undefined || channel !== undefined

  const setFilter = (key: 'status' | 'channel', value: string) => {
    setParams(
      (prev) => {
        const next = new URLSearchParams(prev)
        if (value) next.set(key, value)
        else next.delete(key)
        return next
      },
      { replace: true },
    )
  }

  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6 lg:py-14">
      <PageHeader
        eyebrow="Order history"
        title="My orders"
        description="Every order you've placed, newest first."
        actions={
          <Button variant="secondary" onClick={orders.reload} loading={orders.refreshing} icon={<RefreshCw className="size-4" aria-hidden="true" />}>
            Refresh
          </Button>
        }
      />

      <div className="mt-8 grid grid-cols-1 gap-3 sm:grid-cols-2">
        <SelectField label="Status" value={status ?? ''} onChange={(e) => setFilter('status', e.target.value)}>
          <option value="">All statuses</option>
          {ORDER_STATUSES.map((s) => (
            <option key={s} value={s}>
              {statusLabel(s)}
            </option>
          ))}
        </SelectField>
        <SelectField label="Channel" value={channel ?? ''} onChange={(e) => setFilter('channel', e.target.value)}>
          <option value="">All channels</option>
          {ORDER_CHANNELS.map((c) => (
            <option key={c} value={c}>
              {CHANNEL_LABELS[c]}
            </option>
          ))}
        </SelectField>
      </div>

      <section aria-label="Orders" aria-busy={orders.loading || orders.refreshing} className="mt-8">
        {orders.loading ? (
          <div className="space-y-4">
            {Array.from({ length: 3 }, (_, i) => (
              <Skeleton key={i} className="h-44 rounded-3xl" />
            ))}
          </div>
        ) : orders.error && !orders.data ? (
          <ErrorState error={orders.error} onRetry={orders.reload} title="We couldn't load your orders" />
        ) : sorted.length === 0 ? (
          filtered ? (
            <EmptyState
              icon={SearchX}
              title="No orders match these filters"
              action={
                <Button variant="dark" onClick={() => setParams({}, { replace: true })}>
                  Clear filters
                </Button>
              }
            />
          ) : (
            <EmptyState
              icon={ClipboardList}
              title="No orders yet"
              description="When you place an order it will appear here with its status and tracking."
              action={<ButtonLink to="/menu">Explore the menu</ButtonLink>}
            />
          )
        ) : (
          <>
            {orders.error && (
              <InlineAlert tone="warning" className="mb-4">
                Couldn't refresh: {orders.error.message}
              </InlineAlert>
            )}
            <p className="mb-4 text-sm font-semibold text-ink-500">{pluralize(sorted.length, 'order')}</p>
            <ul className={cn('space-y-4 transition-opacity', orders.refreshing && 'opacity-60')}>
              {sorted.map((order) => (
                <li key={order.id}>
                  <OrderHistoryCard order={order} />
                </li>
              ))}
            </ul>
          </>
        )}
      </section>
    </div>
  )
}
