import { ArrowRight, BookOpenText, ClipboardList, MapPinned, ShoppingBag } from 'lucide-react'
import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { menuApi } from '../../api/menuApi'
import { orderApi } from '../../api/orderApi'
import { ChannelBadge, StatusBadge } from '../../components/ui/Badge'
import { DishImage } from '../../components/ui/Brand'
import { ButtonLink } from '../../components/ui/Button'
import { ErrorState, Skeleton } from '../../components/ui/Feedback'
import { useAuth } from '../../context/AuthContext'
import { useCart } from '../../context/CartContext'
import { useApiQuery } from '../../hooks/useApiQuery'
import { useDocumentTitle } from '../../hooks/useDocumentTitle'
import { CATEGORY_LABELS, formatCurrency, formatRelative, pluralize } from '../../utils/format'
import { isActiveStatus } from '../../utils/orderWorkflow'
import { sortNewestFirst } from '../../utils/orders'

function greeting(hour: number) {
  if (hour < 12) return 'Good morning'
  if (hour < 17) return 'Good afternoon'
  return 'Good evening'
}

export default function CustomerHomePage() {
  useDocumentTitle('Home')
  const { user } = useAuth()
  const { itemCount } = useCart()
  const [hour] = useState(() => new Date().getHours())
  const orders = useApiQuery((signal) => orderApi.list({}, signal), [])
  const menu = useApiQuery((signal) => menuApi.list({ available: true }, signal), [])

  const sorted = useMemo(() => sortNewestFirst(orders.data ?? []), [orders.data])
  const active = sorted.filter((o) => isActiveStatus(o.status))

  const quickLinks = [
    { to: '/menu', icon: BookOpenText, title: 'Browse the menu', body: 'See what the kitchen is cooking today.' },
    {
      to: '/orders',
      icon: ClipboardList,
      title: 'My orders',
      body: orders.data ? `${pluralize(orders.data.length, 'order')} on your account.` : 'Your full order history.',
    },
    {
      to: '/track',
      icon: MapPinned,
      title: 'Track an order',
      body: orders.data ? `${pluralize(active.length, 'order')} in progress.` : 'Follow your order stage by stage.',
    },
  ]

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8 lg:py-14">
      <section className="relative overflow-hidden rounded-[2rem] bg-ink-900 px-6 py-10 text-cream-50 sm:px-10 sm:py-12">
        <div className="absolute -top-20 -right-16 size-64 rounded-full bg-ember-600/30 blur-2xl" aria-hidden="true" />
        <div className="relative max-w-2xl">
          <p className="text-xs font-bold tracking-[0.16em] text-ember-400 uppercase">{greeting(hour)}</p>
          <h1 className="mt-2 font-display text-4xl font-semibold tracking-tight text-balance sm:text-5xl">
            Welcome back, <span className="text-ember-300">{user?.username}</span>
          </h1>
          <p className="mt-3 text-ink-300">What are we cooking for you today?</p>
          <div className="mt-6 flex flex-wrap gap-3">
            <ButtonLink to="/menu" icon={<BookOpenText className="size-4" aria-hidden="true" />}>
              Order now
            </ButtonLink>
            {itemCount > 0 && (
              <ButtonLink to="/cart" variant="outline-dark" icon={<ShoppingBag className="size-4" aria-hidden="true" />}>
                Cart · {pluralize(itemCount, 'item')}
              </ButtonLink>
            )}
          </div>
        </div>
      </section>

      <ul className="mt-8 grid grid-cols-1 gap-4 md:grid-cols-3">
        {quickLinks.map(({ to, icon: Icon, title, body }) => (
          <li key={to}>
            <Link
              to={to}
              className="group flex h-full items-start gap-4 rounded-3xl border border-cream-300/80 bg-cream-50 p-5 shadow-card transition hover:-translate-y-0.5 hover:shadow-lift"
            >
              <span className="flex size-11 shrink-0 items-center justify-center rounded-2xl bg-ember-50 text-ember-600">
                <Icon className="size-5" aria-hidden="true" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block font-bold text-ink-900">{title}</span>
                <span className="mt-0.5 block text-sm text-ink-500">{body}</span>
              </span>
              <ArrowRight className="mt-1 size-4 text-ink-400 transition group-hover:translate-x-0.5" aria-hidden="true" />
            </Link>
          </li>
        ))}
      </ul>

      <div className="mt-12 grid grid-cols-1 gap-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)]">
        <section aria-labelledby="active-orders">
          <div className="flex items-end justify-between">
            <h2 id="active-orders" className="font-display text-2xl font-semibold text-ink-900">
              Orders in progress
            </h2>
            <Link to="/orders" className="text-sm font-semibold text-ember-700 hover:underline">
              View all
            </Link>
          </div>
          <div className="mt-4">
            {orders.loading ? (
              <div className="space-y-3">
                <Skeleton className="h-24 rounded-2xl" />
                <Skeleton className="h-24 rounded-2xl" />
              </div>
            ) : orders.error ? (
              <ErrorState error={orders.error} onRetry={orders.reload} compact />
            ) : active.length === 0 ? (
              <div className="rounded-3xl border border-dashed border-cream-300 bg-cream-50/60 p-8 text-center">
                <p className="font-semibold text-ink-800">Nothing cooking right now</p>
                <p className="mt-1 text-sm text-ink-500">Your next order will show up here as it moves through the kitchen.</p>
              </div>
            ) : (
              <ul className="space-y-3">
                {active.slice(0, 4).map((order) => (
                  <li key={order.id}>
                    <Link
                      to={`/track/${order.id}`}
                      className="block rounded-2xl border border-cream-300/80 bg-cream-50 p-4 shadow-card transition hover:shadow-lift"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <p className="font-mono text-sm font-bold break-all text-ink-900">{order.orderNumber}</p>
                        <StatusBadge status={order.status} channel={order.channel} />
                      </div>
                      <div className="mt-2 flex flex-wrap items-center gap-2 text-xs text-ink-500">
                        <ChannelBadge channel={order.channel} />
                        <span>Placed {formatRelative(order.createdAt)}</span>
                        <span aria-hidden="true">·</span>
                        <span className="font-semibold text-ink-700">{formatCurrency(order.totalAmount)}</span>
                      </div>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </section>

        <section aria-labelledby="from-menu">
          <div className="flex items-end justify-between">
            <h2 id="from-menu" className="font-display text-2xl font-semibold text-ink-900">
              Available now
            </h2>
            <Link to="/menu" className="text-sm font-semibold text-ember-700 hover:underline">
              Full menu
            </Link>
          </div>
          <div className="mt-4">
            {menu.loading ? (
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {Array.from({ length: 4 }, (_, i) => (
                  <Skeleton key={i} className="h-24 rounded-2xl" />
                ))}
              </div>
            ) : menu.error ? (
              <ErrorState error={menu.error} onRetry={menu.reload} compact />
            ) : (menu.data ?? []).length === 0 ? (
              <p className="rounded-3xl border border-dashed border-cream-300 p-8 text-center text-sm text-ink-500">
                No dishes are available right now.
              </p>
            ) : (
              <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {(menu.data ?? []).slice(0, 4).map((item) => (
                  <li key={item.id}>
                    <Link
                      to={`/menu?category=${item.category}`}
                      className="flex items-center gap-3 rounded-2xl border border-cream-300/80 bg-cream-50 p-2.5 shadow-card transition hover:shadow-lift"
                    >
                      <DishImage name={item.name} category={item.category} width={160} height={160} className="size-16 shrink-0 rounded-xl" />
                      <div className="min-w-0">
                        <p className="truncate font-semibold text-ink-900">{item.name}</p>
                        <p className="text-xs text-ink-500">
                          {CATEGORY_LABELS[item.category]} · <span className="font-semibold text-ink-700">{formatCurrency(item.price)}</span>
                        </p>
                      </div>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </section>
      </div>
    </div>
  )
}
