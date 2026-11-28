import { Ban, ChevronRight, Clock3, Eye, Hash, MapPin, MessageSquareText, User } from 'lucide-react'
import type { PendingAction } from '../hooks/useOrderMutations'
import type { Order } from '../types/api'
import { cn, formatCurrency, formatDateTime, minutesSince } from '../utils/format'
import { actionLabel, isTerminalStatus, nextStatus } from '../utils/orderWorkflow'
import { OrderFulfilment, OrderItemsList } from './OrderParts'
import { ChannelBadge, ChefBadge, StatusBadge } from './ui/Badge'
import { Button } from './ui/Button'
import { Modal } from './ui/Modal'

interface OrderActionProps {
  order: Order
  pending: PendingAction
  onAdvance: (order: Order) => void
  onCancel: (order: Order) => void
}

/** Kitchen display card — optimised for a glance and one tap. */
export function KitchenOrderCard({ order, pending, onAdvance, onCancel, onOpen }: OrderActionProps & { onOpen: (order: Order) => void }) {
  const next = nextStatus(order.channel, order.status)
  const waiting = minutesSince(order.createdAt)
  const busy = pending?.orderId === order.id
  const late = waiting !== null && waiting >= 20 && !isTerminalStatus(order.status)

  return (
    <article
      className={cn(
        'flex flex-col rounded-3xl border bg-ink-800 p-5 text-cream-50 shadow-[0_1px_0_rgb(255_255_255/0.04)_inset] transition',
        busy ? 'border-ember-400/60' : 'border-ink-700 hover:border-ink-600',
      )}
      aria-busy={busy || undefined}
    >
      <header className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="font-display text-2xl leading-none font-semibold">#{order.id}</p>
          <p className="mt-1.5 truncate font-mono text-[11px] text-ink-400" title={order.orderNumber}>
            {order.orderNumber}
          </p>
        </div>
        <span
          className={cn(
            'inline-flex shrink-0 items-center gap-1 rounded-full px-2.5 py-1 text-xs font-bold tabular-nums',
            late ? 'bg-chili-400/15 text-chili-400 ring-1 ring-chili-400/40' : 'bg-ink-700 text-ink-200',
          )}
          title={`Placed ${formatDateTime(order.createdAt)}`}
        >
          <Clock3 className="size-3.5" aria-hidden="true" />
          {waiting === null ? '—' : `${waiting} min`}
          {late && <span className="sr-only"> — waiting over 20 minutes</span>}
        </span>
      </header>

      <div className="mt-3 flex flex-wrap gap-1.5">
        <ChannelBadge channel={order.channel} tone="dark" />
        <StatusBadge status={order.status} channel={order.channel} />
        <ChefBadge chefType={order.chefType} tone="dark" />
      </div>

      <div className="mt-3 space-y-1.5 text-sm text-ink-200">
        {order.channel === 'DINE_IN' && (
          <p className="flex items-center gap-2">
            <Hash className="size-4 text-ink-400" aria-hidden="true" />
            Table <strong className="text-lg leading-none text-cream-50">{order.tableNumber ?? '—'}</strong>
          </p>
        )}
        {order.channel === 'DELIVERY' && (
          <p className="flex items-start gap-2">
            <MapPin className="mt-0.5 size-4 shrink-0 text-ink-400" aria-hidden="true" />
            <span className="line-clamp-2 break-words">{order.deliveryAddress}</span>
          </p>
        )}
        <p className="flex items-center gap-2">
          <User className="size-4 text-ink-400" aria-hidden="true" />
          <span className="truncate">{order.customerUsername}</span>
        </p>
      </div>

      <ul className="mt-4 space-y-1.5 border-t border-ink-700 pt-4">
        {order.items.map((item) => (
          <li key={item.id} className="flex items-baseline gap-2.5">
            <span className="min-w-7 rounded-md bg-ink-700 px-1.5 text-center text-sm font-bold tabular-nums">{item.quantity}</span>
            <span className="font-semibold">{item.menuItemName}</span>
          </li>
        ))}
      </ul>

      {order.specialInstructions && (
        <p className="mt-3 flex items-start gap-2 rounded-xl bg-saffron-400/10 px-3 py-2 text-sm text-saffron-100 ring-1 ring-saffron-400/30">
          <MessageSquareText className="mt-0.5 size-4 shrink-0 text-saffron-400" aria-hidden="true" />
          <span className="break-words">{order.specialInstructions}</span>
        </p>
      )}

      <div className="mt-auto pt-5">
        <p className="mb-3 text-right text-sm text-ink-300">
          Total <span className="font-bold text-cream-50 tabular-nums">{formatCurrency(order.totalAmount)}</span>
        </p>
        <div className="flex gap-2">
          {next ? (
            <Button
              className="flex-1"
              size="md"
              loading={busy && pending?.kind === 'status'}
              disabled={busy}
              onClick={() => onAdvance(order)}
              icon={busy && pending?.kind === 'status' ? undefined : <ChevronRight className="size-4" aria-hidden="true" />}
            >
              {actionLabel(next, order.channel)}
            </Button>
          ) : (
            <p className="flex-1 self-center text-sm text-ink-400">No further kitchen steps</p>
          )}
          <Button variant="subtle-dark" size="md" className="px-3" onClick={() => onOpen(order)} aria-label={`Open details for order ${order.id}`}>
            <Eye className="size-4" aria-hidden="true" />
          </Button>
          {!isTerminalStatus(order.status) && (
            <Button
              variant="outline-dark"
              size="md"
              className="px-3"
              disabled={busy}
              loading={busy && pending?.kind === 'cancel'}
              onClick={() => onCancel(order)}
              aria-label={`Cancel order ${order.id}`}
            >
              {!(busy && pending?.kind === 'cancel') && <Ban className="size-4" aria-hidden="true" />}
            </Button>
          )}
        </div>
      </div>
    </article>
  )
}

/** Full order details plus the same workflow actions, in an accessible dialog. */
export function OrderDetailsModal({
  order,
  pending,
  onAdvance,
  onCancel,
  onClose,
}: Omit<OrderActionProps, 'order'> & { order: Order | null; onClose: () => void }) {
  const next = order ? nextStatus(order.channel, order.status) : null
  const busy = order !== null && pending?.orderId === order.id
  return (
    <Modal
      open={order !== null}
      onClose={onClose}
      size="lg"
      title={order ? `Order #${order.id}` : 'Order'}
      description={order ? <span className="font-mono">{order.orderNumber}</span> : undefined}
      footer={
        order && (
          <>
            {!isTerminalStatus(order.status) && (
              <Button variant="secondary" className="text-chili-700" disabled={busy} loading={busy && pending?.kind === 'cancel'} onClick={() => onCancel(order)}>
                Cancel order
              </Button>
            )}
            {next && (
              <Button loading={busy && pending?.kind === 'status'} disabled={busy} onClick={() => onAdvance(order)}>
                {actionLabel(next, order.channel)}
              </Button>
            )}
          </>
        )
      }
    >
      {order && (
        <div className="space-y-6">
          <div className="flex flex-wrap gap-2">
            <ChannelBadge channel={order.channel} />
            <StatusBadge status={order.status} channel={order.channel} />
            <ChefBadge chefType={order.chefType} />
          </div>
          <dl className="grid grid-cols-1 gap-4 text-sm sm:grid-cols-2">
            <div>
              <dt className="text-ink-500">Placed</dt>
              <dd className="font-semibold">{formatDateTime(order.createdAt)}</dd>
            </div>
            <div>
              <dt className="text-ink-500">Last updated</dt>
              <dd className="font-semibold">{formatDateTime(order.updatedAt)}</dd>
            </div>
          </dl>
          <OrderFulfilment order={order} showCustomer />
          <OrderItemsList order={order} />
        </div>
      )}
    </Modal>
  )
}
