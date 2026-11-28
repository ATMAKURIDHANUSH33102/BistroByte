import { ChefHat, RefreshCw } from 'lucide-react'
import { useCallback, useMemo, useState } from 'react'
import { config } from '../../app/config'
import { orderApi } from '../../api/orderApi'
import { KitchenOrderCard, OrderDetailsModal } from '../../components/KitchenOrders'
import { PageHeader } from '../../components/ui/Brand'
import { Button } from '../../components/ui/Button'
import { FilterChips, Switch, type ChipOption } from '../../components/ui/Controls'
import { EmptyState, ErrorState, InlineAlert, Skeleton } from '../../components/ui/Feedback'
import { ConfirmDialog } from '../../components/ui/Modal'
import { useApiQuery } from '../../hooks/useApiQuery'
import { useDocumentTitle } from '../../hooks/useDocumentTitle'
import { useOrderMutations } from '../../hooks/useOrderMutations'
import { usePolling } from '../../hooks/usePolling'
import { DashboardPage } from '../../layouts/DashboardLayout'
import type { Order, OrderChannel, OrderStatus } from '../../types/api'
import { CHANNEL_LABELS, cn, formatTime } from '../../utils/format'
import { isActiveStatus, nextStatus, statusLabel } from '../../utils/orderWorkflow'
import { sortOldestFirst } from '../../utils/orders'

type ChannelFilter = OrderChannel | 'ALL'
type StatusFilter = Exclude<OrderStatus, 'DELIVERED' | 'CANCELLED'> | 'ACTIVE'

const CHANNEL_OPTIONS: ChipOption<ChannelFilter>[] = [
  { value: 'ALL', label: 'All channels' },
  { value: 'DINE_IN', label: CHANNEL_LABELS.DINE_IN },
  { value: 'TAKEAWAY', label: CHANNEL_LABELS.TAKEAWAY },
  { value: 'DELIVERY', label: CHANNEL_LABELS.DELIVERY },
]

const STATUS_OPTIONS: ChipOption<StatusFilter>[] = [
  { value: 'ACTIVE', label: 'All active' },
  { value: 'PLACED', label: statusLabel('PLACED') },
  { value: 'CONFIRMED', label: statusLabel('CONFIRMED') },
  { value: 'PREPARING', label: statusLabel('PREPARING') },
  { value: 'READY_FOR_PICKUP', label: statusLabel('READY_FOR_PICKUP') },
  { value: 'OUT_FOR_DELIVERY', label: statusLabel('OUT_FOR_DELIVERY') },
]

const LANES: Array<{ title: string; statuses: OrderStatus[] }> = [
  { title: 'New', statuses: ['PLACED'] },
  { title: 'Confirmed', statuses: ['CONFIRMED'] },
  { title: 'Preparing', statuses: ['PREPARING'] },
  { title: 'Ready / on the way', statuses: ['READY_FOR_PICKUP', 'OUT_FOR_DELIVERY'] },
]

export default function KitchenBoardPage() {
  useDocumentTitle('Kitchen board')
  const [channel, setChannel] = useState<ChannelFilter>('ALL')
  const [status, setStatus] = useState<StatusFilter>('ACTIVE')
  const [autoRefresh, setAutoRefresh] = useState(config.kitchenPollMs > 0)
  const [selectedId, setSelectedId] = useState<number | null>(null)
  const [cancelTarget, setCancelTarget] = useState<Order | null>(null)

  // Server-side filtering: GET /api/orders?status=&channel= (staff and admin see all customers' orders).
  const orders = useApiQuery(
    (signal) =>
      orderApi.list({ channel: channel === 'ALL' ? undefined : channel, status: status === 'ACTIVE' ? undefined : status }, signal),
    [channel, status],
  )
  usePolling(orders.reload, config.kitchenPollMs, autoRefresh)

  const { setData, reload } = orders
  const replaceOrder = useCallback(
    (updated: Order) => {
      setData((list) => list?.map((o) => (o.id === updated.id ? updated : o)))
      reload()
    },
    [setData, reload],
  )
  const { pending, updateStatus, cancel } = useOrderMutations(replaceOrder)

  const active = useMemo(() => sortOldestFirst((orders.data ?? []).filter((o) => isActiveStatus(o.status))), [orders.data])
  const selected = orders.data?.find((o) => o.id === selectedId) ?? null

  const advance = (order: Order) => {
    const next = nextStatus(order.channel, order.status)
    if (next) void updateStatus(order, next)
  }

  const cards = (list: Order[]) =>
    list.map((order) => (
      <KitchenOrderCard
        key={order.id}
        order={order}
        pending={pending}
        onAdvance={advance}
        onCancel={setCancelTarget}
        onOpen={(o) => setSelectedId(o.id)}
      />
    ))

  return (
    <DashboardPage tone="dark">
      <PageHeader
        tone="dark"
        eyebrow="Kitchen display"
        title="Kitchen board"
        description="Active orders, oldest first. Every status change is sent to the order service and shown once it confirms."
        actions={
          <Button variant="subtle-dark" onClick={orders.reload} loading={orders.refreshing} icon={<RefreshCw className="size-4" aria-hidden="true" />}>
            Refresh
          </Button>
        }
      />

      <div className="mt-8 flex flex-col gap-3 rounded-3xl border border-ink-800 bg-ink-900 p-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="min-w-0 space-y-2">
          <FilterChips tone="dark" label="Channel" options={CHANNEL_OPTIONS} value={channel} onChange={setChannel} />
          <FilterChips tone="dark" label="Status" options={STATUS_OPTIONS} value={status} onChange={setStatus} />
        </div>
        <div className="flex shrink-0 flex-col gap-1 text-sm text-ink-300 lg:items-end">
          {config.kitchenPollMs > 0 && (
            <label className="inline-flex items-center gap-2 font-semibold text-ink-200">
              <Switch checked={autoRefresh} onChange={setAutoRefresh} label="Auto-refresh kitchen board" />
              Auto-refresh every {Math.round(config.kitchenPollMs / 1000)}s
            </label>
          )}
          <p className="text-xs" aria-live="polite">
            {orders.updatedAt ? `Updated ${formatTime(orders.updatedAt)}` : 'Loading…'}
          </p>
        </div>
      </div>

      <section aria-label="Active orders" aria-busy={orders.loading || orders.refreshing} className="mt-8">
        {orders.loading ? (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
            {Array.from({ length: 4 }, (_, i) => (
              <Skeleton key={i} className="h-80 rounded-3xl" />
            ))}
          </div>
        ) : orders.error && !orders.data ? (
          <ErrorState tone="dark" error={orders.error} onRetry={orders.reload} title="The kitchen board couldn't load" />
        ) : (
          <>
            {orders.error && (
              <InlineAlert tone="warning" className="mb-6">
                Showing the last data received. Refresh failed: {orders.error.message}
              </InlineAlert>
            )}
            {active.length === 0 ? (
              <EmptyState
                tone="dark"
                icon={ChefHat}
                title="All caught up"
                description={
                  status === 'ACTIVE' && channel === 'ALL'
                    ? 'There are no active orders. New orders will appear here when customers place them.'
                    : 'No active orders match these filters.'
                }
              />
            ) : status === 'ACTIVE' ? (
              <div className={cn('grid gap-6 transition-opacity md:grid-cols-2 xl:grid-cols-4', orders.refreshing && 'opacity-70')}>
                {LANES.map((lane) => {
                  const laneOrders = active.filter((o) => lane.statuses.includes(o.status))
                  return (
                    <section key={lane.title} aria-label={`${lane.title} orders`} className="min-w-0">
                      <h2 className="mb-3 flex items-center justify-between px-1 text-sm font-bold tracking-wide text-ink-300 uppercase">
                        {lane.title}
                        <span className="rounded-full bg-ink-800 px-2 py-0.5 text-xs text-cream-100 tabular-nums">{laneOrders.length}</span>
                      </h2>
                      <div className="space-y-4">
                        {laneOrders.length === 0 ? (
                          <p className="rounded-3xl border border-dashed border-ink-700 p-6 text-center text-sm text-ink-400">Nothing here</p>
                        ) : (
                          cards(laneOrders)
                        )}
                      </div>
                    </section>
                  )
                })}
              </div>
            ) : (
              <div className={cn('grid gap-4 transition-opacity md:grid-cols-2 xl:grid-cols-3', orders.refreshing && 'opacity-70')}>
                {cards(active)}
              </div>
            )}
          </>
        )}
      </section>

      <OrderDetailsModal
        order={selected}
        pending={pending}
        onAdvance={advance}
        onCancel={setCancelTarget}
        onClose={() => setSelectedId(null)}
      />

      <ConfirmDialog
        open={cancelTarget !== null}
        title={`Cancel order #${cancelTarget?.id ?? ''}?`}
        description={
          <>
            <span className="font-mono">{cancelTarget?.orderNumber}</span> will be marked cancelled and leave the kitchen board. The
            customer will see the cancellation on their tracking page.
          </>
        }
        confirmLabel="Cancel order"
        loading={cancelTarget !== null && pending?.orderId === cancelTarget.id}
        onConfirm={async () => {
          if (cancelTarget && (await cancel(cancelTarget))) setCancelTarget(null)
        }}
        onClose={() => setCancelTarget(null)}
      />
    </DashboardPage>
  )
}
