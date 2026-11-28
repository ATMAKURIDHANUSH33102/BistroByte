import { ArrowLeft, Ban, Clock3, RefreshCw, Timer } from 'lucide-react'
import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { config } from '../../app/config'
import { isApiError } from '../../api/errors'
import { orderApi } from '../../api/orderApi'
import { OrderFulfilment, OrderItemsList } from '../../components/OrderParts'
import { KitchenLog, ProgressStepper } from '../../components/TrackingTimeline'
import { ChannelBadge, StatusBadge } from '../../components/ui/Badge'
import { Button } from '../../components/ui/Button'
import { Switch } from '../../components/ui/Controls'
import { ErrorState, InlineAlert, Skeleton } from '../../components/ui/Feedback'
import { ConfirmDialog } from '../../components/ui/Modal'
import { useToast } from '../../context/ToastContext'
import { useApiQuery } from '../../hooks/useApiQuery'
import { useDocumentTitle } from '../../hooks/useDocumentTitle'
import { usePolling } from '../../hooks/usePolling'
import { formatDateTime, formatTime } from '../../utils/format'
import { isTerminalStatus, statusLabel } from '../../utils/orderWorkflow'
import { INVALID_ORDER_LINK, parseOrderId } from '../../utils/params'

export default function TrackOrderPage() {
  const { orderId } = useParams()
  const id = parseOrderId(orderId)
  const { notify } = useToast()
  const [autoRefresh, setAutoRefresh] = useState(config.trackingPollMs > 0)
  const [confirmCancel, setConfirmCancel] = useState(false)
  const [cancelling, setCancelling] = useState(false)

  // GET /api/orders/{id}/track — ownership enforced by the Order Service.
  const tracking = useApiQuery((signal) => orderApi.track(id!, signal), [id], { enabled: id !== null })
  // GET /api/orders/{id} — for the item list and fulfilment details.
  const order = useApiQuery((signal) => orderApi.get(id!, signal), [id], { enabled: id !== null })

  const status = tracking.data?.currentStatus
  const terminal = status ? isTerminalStatus(status) : false
  useDocumentTitle(tracking.data ? `Tracking ${statusLabel(tracking.data.currentStatus, tracking.data.channel)}` : 'Track order')

  const refresh = () => {
    tracking.reload()
    order.reload()
  }

  // Periodic polling (not push): stops when disabled, when the order is finished, or on unmount.
  usePolling(refresh, config.trackingPollMs, autoRefresh && !terminal && !tracking.error)

  const handleCancel = async () => {
    if (id === null) return
    setCancelling(true)
    try {
      const updated = await orderApi.cancel(id)
      order.setData(() => updated)
      tracking.reload()
      notify({ tone: 'success', title: 'Order cancelled' })
    } catch (error) {
      notify({ tone: 'error', title: "The order couldn't be cancelled", description: isApiError(error) ? error.message : undefined })
      refresh()
    } finally {
      setCancelling(false)
      setConfirmCancel(false)
    }
  }

  const eta = tracking.data?.estimatedMinutesRemaining
  const showEta = !terminal && typeof eta === 'number' && eta > 0

  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6 lg:py-14">
      <Link to="/track" className="inline-flex items-center gap-1.5 text-sm font-semibold text-ink-600 hover:text-ink-900">
        <ArrowLeft className="size-4" aria-hidden="true" />
        Track another order
      </Link>

      <div className="mt-6">
        {id === null ? (
          <ErrorState error={INVALID_ORDER_LINK} title="Order not found" />
        ) : tracking.loading ? (
          <div className="space-y-4">
            <Skeleton className="h-36 rounded-3xl" />
            <Skeleton className="h-48 rounded-3xl" />
          </div>
        ) : tracking.error && !tracking.data ? (
          <ErrorState
            error={tracking.error}
            onRetry={tracking.reload}
            title={tracking.error.kind === 'forbidden' ? "This order isn't on your account" : tracking.error.kind === 'not-found' ? 'Order not found' : undefined}
          />
        ) : tracking.data ? (
          <div className="animate-fade space-y-6">
            <section className="rounded-[2rem] border border-cream-300/80 bg-cream-50 p-6 shadow-card sm:p-8" aria-labelledby="tracking-title">
              <div className="flex flex-col gap-5 lg:flex-row lg:items-start lg:justify-between">
                <div className="min-w-0">
                  <p className="eyebrow">Order tracking</p>
                  <h1 id="tracking-title" className="mt-1 font-display text-3xl font-semibold tracking-tight text-ink-900 sm:text-4xl">
                    {statusLabel(tracking.data.currentStatus, tracking.data.channel)}
                  </h1>
                  <p className="mt-2 font-mono text-sm font-semibold break-all text-ink-600">{tracking.data.orderNumber}</p>
                  <div className="mt-3 flex flex-wrap gap-2">
                    <ChannelBadge channel={tracking.data.channel} />
                    <StatusBadge status={tracking.data.currentStatus} channel={tracking.data.channel} />
                  </div>
                </div>

                {showEta ? (
                  <div className="flex items-center gap-4 rounded-3xl bg-ink-900 px-5 py-4 text-cream-50">
                    <Timer className="size-8 text-ember-400" aria-hidden="true" />
                    <div>
                      <p className="text-xs font-bold tracking-wide text-ink-300 uppercase">Estimated time</p>
                      <p className="text-2xl font-bold">
                        ~{eta} <span className="text-base font-semibold">min</span>
                      </p>
                      <p className="text-xs text-ink-400">Estimate provided by the restaurant</p>
                    </div>
                  </div>
                ) : terminal ? (
                  <div className="flex items-center gap-3 rounded-3xl bg-cream-200 px-5 py-4 text-ink-800">
                    {status === 'CANCELLED' ? <Ban className="size-6" aria-hidden="true" /> : <Clock3 className="size-6" aria-hidden="true" />}
                    <p className="text-sm font-semibold">{status === 'CANCELLED' ? 'This order was cancelled.' : 'This order is complete. Enjoy!'}</p>
                  </div>
                ) : null}
              </div>

              <div className="mt-8">
                <ProgressStepper tracking={tracking.data} />
              </div>

              <div className="mt-8 flex flex-col gap-4 border-t border-cream-200 pt-5 sm:flex-row sm:items-center sm:justify-between">
                <div className="text-xs text-ink-500" aria-live="polite">
                  <p>
                    Checked at {tracking.updatedAt ? formatTime(tracking.updatedAt) : '—'}
                    {tracking.data.lastUpdated && ` · Kitchen last updated ${formatDateTime(tracking.data.lastUpdated)}`}
                  </p>
                  {tracking.error && <p className="mt-1 font-semibold text-chili-600">Latest refresh failed: {tracking.error.message}</p>}
                </div>
                <div className="flex flex-wrap items-center gap-3">
                  {config.trackingPollMs > 0 && !terminal && (
                    <label className="inline-flex items-center gap-2 text-sm font-semibold text-ink-700">
                      <Switch checked={autoRefresh} onChange={setAutoRefresh} label="Auto-refresh tracking" />
                      Auto-refresh every {Math.round(config.trackingPollMs / 1000)}s
                    </label>
                  )}
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={refresh}
                    loading={tracking.refreshing}
                    icon={<RefreshCw className="size-4" aria-hidden="true" />}
                  >
                    Refresh now
                  </Button>
                </div>
              </div>
            </section>

            <div className="grid grid-cols-1 gap-6 md:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)]">
              <section aria-labelledby="log-title" className="rounded-3xl border border-cream-300/80 bg-cream-50 p-6 shadow-card">
                <h2 id="log-title" className="font-display text-xl font-semibold text-ink-900">
                  Kitchen updates
                </h2>
                <p className="mt-1 text-xs text-ink-500">As reported by the order service.</p>
                <div className="mt-5">
                  <KitchenLog entries={tracking.data.progressTimeline} />
                </div>
              </section>

              <section aria-labelledby="order-title" className="rounded-3xl border border-cream-300/80 bg-cream-50 p-6 shadow-card">
                <h2 id="order-title" className="font-display text-xl font-semibold text-ink-900">
                  Your order
                </h2>
                {order.data ? (
                  <>
                    <div className="mt-4">
                      <OrderFulfilment order={order.data} />
                    </div>
                    <OrderItemsList order={order.data} />
                    {order.data.status === 'PLACED' && (
                      <Button
                        variant="secondary"
                        size="sm"
                        className="mt-5 text-chili-700"
                        onClick={() => setConfirmCancel(true)}
                        icon={<Ban className="size-4" aria-hidden="true" />}
                      >
                        Cancel order
                      </Button>
                    )}
                  </>
                ) : order.error ? (
                  <InlineAlert className="mt-4">{order.error.message}</InlineAlert>
                ) : (
                  <Skeleton className="mt-4 h-40" />
                )}
              </section>
            </div>
          </div>
        ) : null}
      </div>

      <ConfirmDialog
        open={confirmCancel}
        title="Cancel this order?"
        description="The kitchen hasn't confirmed it yet, so it can still be cancelled. This can't be undone."
        confirmLabel="Cancel order"
        loading={cancelling}
        onConfirm={handleCancel}
        onClose={() => setConfirmCancel(false)}
      />
    </div>
  )
}
