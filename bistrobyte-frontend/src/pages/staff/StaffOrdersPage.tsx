import { ClipboardList, Eye, RefreshCw, Search, SearchX } from 'lucide-react'
import { useCallback, useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { orderApi } from '../../api/orderApi'
import { OrderDetailsModal } from '../../components/KitchenOrders'
import { ChannelBadge, StatusBadge } from '../../components/ui/Badge'
import { PageHeader } from '../../components/ui/Brand'
import { Button } from '../../components/ui/Button'
import { EmptyState, ErrorState, InlineAlert, Skeleton } from '../../components/ui/Feedback'
import { SelectField, TextField } from '../../components/ui/Field'
import { ConfirmDialog } from '../../components/ui/Modal'
import { useApiQuery } from '../../hooks/useApiQuery'
import { useDocumentTitle } from '../../hooks/useDocumentTitle'
import { useOrderMutations } from '../../hooks/useOrderMutations'
import { DashboardPage } from '../../layouts/DashboardLayout'
import { ORDER_CHANNELS, ORDER_STATUSES, type Order, type OrderChannel, type OrderStatus } from '../../types/api'
import { CHANNEL_LABELS, cn, formatCurrency, formatDateTime, pluralize } from '../../utils/format'
import { actionLabel, nextStatus, statusLabel } from '../../utils/orderWorkflow'
import { sortNewestFirst } from '../../utils/orders'

export default function StaffOrdersPage() {
  useDocumentTitle('Orders')
  const [params, setParams] = useSearchParams()
  const status = (ORDER_STATUSES as readonly string[]).includes(params.get('status') ?? '') ? (params.get('status') as OrderStatus) : undefined
  const channel = (ORDER_CHANNELS as readonly string[]).includes(params.get('channel') ?? '')
    ? (params.get('channel') as OrderChannel)
    : undefined
  const [search, setSearch] = useState('')
  const [selectedId, setSelectedId] = useState<number | null>(null)
  const [cancelTarget, setCancelTarget] = useState<Order | null>(null)

  // Combined status + channel filters are applied by the Order Service.
  const orders = useApiQuery((signal) => orderApi.list({ status, channel }, signal), [status, channel])
  const { setData, reload } = orders
  const replaceOrder = useCallback(
    (updated: Order) => {
      setData((list) => list?.map((o) => (o.id === updated.id ? updated : o)))
      reload()
    },
    [setData, reload],
  )
  const { pending, updateStatus, cancel } = useOrderMutations(replaceOrder)

  const visible = useMemo(() => {
    const needle = search.trim().toLowerCase()
    return sortNewestFirst(orders.data ?? []).filter(
      (o) => !needle || o.orderNumber.toLowerCase().includes(needle) || o.customerUsername.toLowerCase().includes(needle) || String(o.id) === needle,
    )
  }, [orders.data, search])
  const selected = orders.data?.find((o) => o.id === selectedId) ?? null

  const setFilter = (key: 'status' | 'channel', value: string) =>
    setParams(
      (prev) => {
        const next = new URLSearchParams(prev)
        if (value) next.set(key, value)
        else next.delete(key)
        return next
      },
      { replace: true },
    )

  const advance = (order: Order) => {
    const next = nextStatus(order.channel, order.status)
    if (next) void updateStatus(order, next)
  }

  const filtersActive = Boolean(status || channel || search)

  return (
    <DashboardPage>
      <PageHeader
        eyebrow="Operations"
        title="Orders"
        description="Every order across dine-in, takeaway and delivery. Filter by status and channel; open an order to update it."
        actions={
          <Button variant="secondary" onClick={orders.reload} loading={orders.refreshing} icon={<RefreshCw className="size-4" aria-hidden="true" />}>
            Refresh
          </Button>
        }
      />

      <div className="mt-8 grid grid-cols-1 gap-3 rounded-3xl border border-cream-300/80 bg-cream-50 p-4 shadow-card md:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)_minmax(0,1fr)_auto] md:items-end">
        <TextField
          label="Search"
          placeholder="Order number, customer or #id"
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          icon={<Search className="size-4" aria-hidden="true" />}
        />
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
        <Button
          variant="ghost"
          disabled={!filtersActive}
          onClick={() => {
            setSearch('')
            setParams({}, { replace: true })
          }}
        >
          Clear
        </Button>
      </div>

      <section aria-label="Order list" aria-busy={orders.loading || orders.refreshing} className="mt-6">
        {orders.loading ? (
          <div className="space-y-3">
            {Array.from({ length: 5 }, (_, i) => (
              <Skeleton key={i} className="h-16 rounded-2xl" />
            ))}
          </div>
        ) : orders.error && !orders.data ? (
          <ErrorState error={orders.error} onRetry={orders.reload} title="Orders couldn't be loaded" />
        ) : visible.length === 0 ? (
          filtersActive ? (
            <EmptyState icon={SearchX} title="No orders match" description="Try a different status, channel or search." />
          ) : (
            <EmptyState icon={ClipboardList} title="No orders yet" description="Orders placed by customers will appear here." />
          )
        ) : (
          <>
            {orders.error && (
              <InlineAlert tone="warning" className="mb-4">
                Refresh failed: {orders.error.message}
              </InlineAlert>
            )}
            <p className="mb-3 text-sm font-semibold text-ink-500">{pluralize(visible.length, 'order')}</p>

            {/* Desktop table */}
            <div className={cn('hidden overflow-hidden rounded-3xl border border-cream-300/80 bg-cream-50 shadow-card lg:block', orders.refreshing && 'opacity-70')}>
              <table className="w-full text-left text-sm">
                <thead className="border-b border-cream-200 bg-cream-100/70 text-xs font-bold tracking-wide text-ink-500 uppercase">
                  <tr>
                    <th scope="col" className="px-5 py-3">
                      Order
                    </th>
                    <th scope="col" className="px-3 py-3">
                      Customer
                    </th>
                    <th scope="col" className="px-3 py-3">
                      Channel
                    </th>
                    <th scope="col" className="px-3 py-3">
                      Status
                    </th>
                    <th scope="col" className="px-3 py-3 text-right">
                      Total
                    </th>
                    <th scope="col" className="px-3 py-3">
                      Placed
                    </th>
                    <th scope="col" className="px-5 py-3 text-right">
                      <span className="sr-only">Actions</span>
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-cream-200">
                  {visible.map((order) => {
                    const next = nextStatus(order.channel, order.status)
                    const busy = pending?.orderId === order.id
                    return (
                      <tr key={order.id} className="transition hover:bg-cream-100/60">
                        <td className="px-5 py-3.5">
                          <p className="font-bold text-ink-900">#{order.id}</p>
                          <p className="font-mono text-xs text-ink-500">{order.orderNumber}</p>
                        </td>
                        <td className="px-3 py-3.5 font-semibold text-ink-800">{order.customerUsername}</td>
                        <td className="px-3 py-3.5">
                          <ChannelBadge channel={order.channel} />
                          {order.channel === 'DINE_IN' && <p className="mt-1 text-xs text-ink-500">Table {order.tableNumber ?? '—'}</p>}
                        </td>
                        <td className="px-3 py-3.5">
                          <StatusBadge status={order.status} channel={order.channel} />
                        </td>
                        <td className="px-3 py-3.5 text-right font-bold tabular-nums">{formatCurrency(order.totalAmount)}</td>
                        <td className="px-3 py-3.5 text-ink-600">{formatDateTime(order.createdAt)}</td>
                        <td className="px-5 py-3.5">
                          <div className="flex justify-end gap-2">
                            {next && (
                              <Button size="sm" loading={busy && pending?.kind === 'status'} disabled={busy} onClick={() => advance(order)}>
                                {actionLabel(next, order.channel)}
                              </Button>
                            )}
                            <Button size="sm" variant="secondary" onClick={() => setSelectedId(order.id)} icon={<Eye className="size-4" aria-hidden="true" />}>
                              View
                            </Button>
                          </div>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>

            {/* Mobile / tablet cards */}
            <ul className={cn('space-y-3 lg:hidden', orders.refreshing && 'opacity-70')}>
              {visible.map((order) => {
                const next = nextStatus(order.channel, order.status)
                const busy = pending?.orderId === order.id
                return (
                  <li key={order.id} className="rounded-3xl border border-cream-300/80 bg-cream-50 p-4 shadow-card">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="font-bold text-ink-900">
                          #{order.id} · {order.customerUsername}
                        </p>
                        <p className="truncate font-mono text-xs text-ink-500">{order.orderNumber}</p>
                      </div>
                      <p className="font-bold tabular-nums">{formatCurrency(order.totalAmount)}</p>
                    </div>
                    <div className="mt-3 flex flex-wrap gap-2">
                      <ChannelBadge channel={order.channel} />
                      <StatusBadge status={order.status} channel={order.channel} />
                    </div>
                    <p className="mt-2 text-xs text-ink-500">{formatDateTime(order.createdAt)}</p>
                    <div className="mt-4 flex flex-wrap gap-2">
                      {next && (
                        <Button size="sm" loading={busy && pending?.kind === 'status'} disabled={busy} onClick={() => advance(order)}>
                          {actionLabel(next, order.channel)}
                        </Button>
                      )}
                      <Button size="sm" variant="secondary" onClick={() => setSelectedId(order.id)}>
                        Details
                      </Button>
                    </div>
                  </li>
                )
              })}
            </ul>
          </>
        )}
      </section>

      <OrderDetailsModal order={selected} pending={pending} onAdvance={advance} onCancel={setCancelTarget} onClose={() => setSelectedId(null)} />

      <ConfirmDialog
        open={cancelTarget !== null}
        title={`Cancel order #${cancelTarget?.id ?? ''}?`}
        description={
          <>
            <span className="font-mono">{cancelTarget?.orderNumber}</span> will be marked cancelled. The customer will see the cancellation
            on their tracking page.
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
