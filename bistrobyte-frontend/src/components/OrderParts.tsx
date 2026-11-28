import { ChefHat, ChevronRight, Hash, MapPin, MessageSquareText, User } from 'lucide-react'
import { Link } from 'react-router-dom'
import type { Order } from '../types/api'
import { cn, formatChefType, formatCurrency, formatDateTime, formatRelative, pluralize } from '../utils/format'
import { ChannelBadge, StatusBadge } from './ui/Badge'

/** Items exactly as the Order Service priced them. */
export function OrderItemsList({ order, tone = 'light' }: { order: Order; tone?: 'light' | 'dark' }) {
  const dark = tone === 'dark'
  return (
    <div>
      <ul className={cn('divide-y', dark ? 'divide-ink-700' : 'divide-cream-200')}>
        {order.items.map((item) => (
          <li key={item.id} className="flex items-baseline gap-3 py-3">
            <span
              className={cn(
                'inline-flex min-w-8 justify-center rounded-lg px-1.5 py-0.5 text-sm font-bold tabular-nums',
                dark ? 'bg-ink-700 text-cream-50' : 'bg-cream-200 text-ink-800',
              )}
            >
              {item.quantity}×
            </span>
            <div className="min-w-0 flex-1">
              <p className={cn('font-semibold', dark ? 'text-cream-50' : 'text-ink-900')}>{item.menuItemName}</p>
              <p className={cn('text-xs', dark ? 'text-ink-300' : 'text-ink-500')}>
                {formatCurrency(item.unitPrice)} each · Menu item #{item.menuItemId}
              </p>
            </div>
            <span className={cn('font-semibold tabular-nums', dark ? 'text-cream-100' : 'text-ink-900')}>{formatCurrency(item.subtotal)}</span>
          </li>
        ))}
      </ul>
      {(order.loyaltyDiscount ?? 0) > 0 && (
        <div className={cn('mt-2 space-y-1.5 border-t pt-3 text-sm', dark ? 'border-ink-700' : 'border-cream-200')}>
          <div className="flex items-baseline justify-between">
            <span className={dark ? 'text-ink-300' : 'text-ink-600'}>Subtotal</span>
            <span className={cn('font-semibold tabular-nums', dark ? 'text-cream-100' : 'text-ink-800')}>
              {formatCurrency(order.subtotal ?? order.totalAmount + (order.loyaltyDiscount ?? 0))}
            </span>
          </div>
          <div className="flex items-baseline justify-between text-basil-600">
            <span>Bistro discount ({order.loyaltyPointsRedeemed ?? 0} pts)</span>
            <span className="font-semibold tabular-nums">-{formatCurrency(order.loyaltyDiscount)}</span>
          </div>
        </div>
      )}
      <div className={cn('mt-2 flex items-baseline justify-between border-t pt-4', dark ? 'border-ink-600' : 'border-cream-300')}>
        <span className={cn('text-sm font-semibold', dark ? 'text-ink-300' : 'text-ink-600')}>Total charged</span>
        <span className={cn('text-xl font-bold tabular-nums', dark ? 'text-cream-50' : 'text-ink-900')}>{formatCurrency(order.totalAmount)}</span>
      </div>
    </div>
  )
}

/** Channel-specific delivery details plus special instructions. */
export function OrderFulfilment({ order, tone = 'light', showCustomer = false }: { order: Order; tone?: 'light' | 'dark'; showCustomer?: boolean }) {
  const dark = tone === 'dark'
  const row = cn('flex items-start gap-2.5 text-sm', dark ? 'text-ink-200' : 'text-ink-700')
  const icon = cn('mt-0.5 size-4 shrink-0', dark ? 'text-ink-400' : 'text-ink-400')
  return (
    <div className="space-y-2">
      {showCustomer && (
        <p className={row}>
          <User className={icon} aria-hidden="true" />
          <span>
            Customer <strong className={dark ? 'text-cream-50' : 'text-ink-900'}>{order.customerUsername}</strong>
          </span>
        </p>
      )}
      {order.channel === 'DINE_IN' && (
        <p className={row}>
          <Hash className={icon} aria-hidden="true" />
          <span>
            Table <strong className={dark ? 'text-cream-50' : 'text-ink-900'}>{order.tableNumber ?? '—'}</strong>
          </span>
        </p>
      )}
      {order.channel === 'DELIVERY' && (
        <p className={row}>
          <MapPin className={icon} aria-hidden="true" />
          <span className="break-words">{order.deliveryAddress ?? 'No address on file'}</span>
        </p>
      )}
      <p className={row}>
        <ChefHat className={icon} aria-hidden="true" />
        <span>
          Chef <strong className={dark ? 'text-cream-50' : 'text-ink-900'}>{formatChefType(order.chefType)}</strong>
        </span>
      </p>
      {order.specialInstructions && (
        <p
          className={cn(
            'flex items-start gap-2.5 rounded-xl px-3 py-2 text-sm',
            dark ? 'bg-saffron-400/10 text-saffron-100 ring-1 ring-saffron-400/30' : 'bg-saffron-50 text-saffron-700 ring-1 ring-saffron-100',
          )}
        >
          <MessageSquareText className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
          <span className="break-words">
            <span className="font-bold">Note: </span>
            {order.specialInstructions}
          </span>
        </p>
      )}
    </div>
  )
}

/** Customer order history row. */
export function OrderHistoryCard({ order }: { order: Order }) {
  const itemCount = order.items.reduce((n, i) => n + i.quantity, 0)
  return (
    <article className="group rounded-3xl border border-cream-300/80 bg-cream-50 p-5 shadow-card transition hover:shadow-lift sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xs font-semibold text-ink-500">
            Order #{order.id} · {formatDateTime(order.createdAt)}
          </p>
          <h3 className="mt-1 font-mono text-base font-bold break-all text-ink-900">{order.orderNumber}</h3>
        </div>
        <div className="flex flex-wrap gap-2">
          <ChannelBadge channel={order.channel} />
          <StatusBadge status={order.status} channel={order.channel} />
        </div>
      </div>

      <p className="mt-4 line-clamp-2 text-sm text-ink-600">
        {order.items.map((i) => `${i.quantity}× ${i.menuItemName}`).join(' · ')}
      </p>

      <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-cream-200 pt-4">
        <p className="text-sm text-ink-500">
          {pluralize(itemCount, 'item')} · <span className="font-bold text-ink-900 tabular-nums">{formatCurrency(order.totalAmount)}</span>
        </p>
        <div className="flex gap-2">
          <Link
            to={`/orders/${order.id}`}
            className="inline-flex h-9 items-center rounded-full border border-cream-300 bg-cream-50 px-3.5 text-sm font-semibold text-ink-800 transition hover:border-ink-300"
          >
            Details
          </Link>
          <Link
            to={`/track/${order.id}`}
            className="inline-flex h-9 items-center gap-1 rounded-full bg-ink-900 px-3.5 text-sm font-semibold text-cream-50 transition hover:bg-ink-700"
          >
            Track
            <ChevronRight className="size-4" aria-hidden="true" />
          </Link>
        </div>
      </div>
    </article>
  )
}

export function OrderAge({ createdAt, className }: { createdAt: string; className?: string }) {
  return (
    <time dateTime={createdAt} title={formatDateTime(createdAt)} className={className}>
      {formatRelative(createdAt)}
    </time>
  )
}
