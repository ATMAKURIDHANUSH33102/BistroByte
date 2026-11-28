import { ArrowRight, Ban, ChefHat, ClipboardList, Banknote, RefreshCw, Users, UtensilsCrossed, type LucideIcon } from 'lucide-react'
import { useMemo } from 'react'
import { Link } from 'react-router-dom'
import { config } from '../../app/config'
import { menuApi } from '../../api/menuApi'
import { orderApi } from '../../api/orderApi'
import { userApi } from '../../api/userApi'
import { ChartCard, HorizontalBars, TimeColumns, type Datum } from '../../components/charts'
import { ChannelBadge, StatusBadge } from '../../components/ui/Badge'
import { PageHeader } from '../../components/ui/Brand'
import { Button } from '../../components/ui/Button'
import { EmptyState, ErrorState, InlineAlert, Skeleton } from '../../components/ui/Feedback'
import { useApiQuery } from '../../hooks/useApiQuery'
import { useDocumentTitle } from '../../hooks/useDocumentTitle'
import { DashboardPage } from '../../layouts/DashboardLayout'
import { ORDER_CHANNELS, ORDER_STATUSES, type Order } from '../../types/api'
import { CHANNEL_LABELS, formatCompactCurrency, formatCurrency, formatRelative, parseBackendDate, pluralize } from '../../utils/format'
import { isActiveStatus, statusLabel } from '../../utils/orderWorkflow'
import { sortNewestFirst } from '../../utils/orders'

const dayFormatter = new Intl.DateTimeFormat(config.locale, { weekday: 'short', day: 'numeric' })

function lastSevenDays(orders: Order[]): Datum[] {
  const days: Array<{ key: string; label: string; value: number }> = []
  const today = new Date()
  for (let offset = 6; offset >= 0; offset--) {
    const d = new Date(today.getFullYear(), today.getMonth(), today.getDate() - offset)
    days.push({ key: d.toDateString(), label: dayFormatter.format(d), value: 0 })
  }
  for (const order of orders) {
    if (order.status === 'CANCELLED') continue
    const created = parseBackendDate(order.createdAt)
    const bucket = created && days.find((d) => d.key === created.toDateString())
    if (bucket) bucket.value += order.totalAmount
  }
  return days.map(({ label, value }) => ({ label, value: Math.round(value * 100) / 100 }))
}

export default function AdminDashboardPage() {
  useDocumentTitle('Admin dashboard')
  // All three are real admin-authorised endpoints; nothing on this page is mocked.
  const orders = useApiQuery((signal) => orderApi.list({}, signal), [])
  const menu = useApiQuery((signal) => menuApi.list({}, signal), [])
  const users = useApiQuery((signal) => userApi.listAll(signal), [])

  const stats = useMemo(() => {
    const list = orders.data ?? []
    const nonCancelled = list.filter((o) => o.status !== 'CANCELLED')
    return {
      total: list.length,
      active: list.filter((o) => isActiveStatus(o.status)).length,
      revenue: nonCancelled.reduce((sum, o) => sum + o.totalAmount, 0),
      byChannel: ORDER_CHANNELS.map((c) => ({ label: CHANNEL_LABELS[c], value: list.filter((o) => o.channel === c).length })),
      byStatus: ORDER_STATUSES.map((s) => ({ label: statusLabel(s), value: list.filter((o) => o.status === s).length })),
      week: lastSevenDays(list),
      recent: sortNewestFirst(list).slice(0, 6),
    }
  }, [orders.data])

  const soldOut = (menu.data ?? []).filter((i) => !i.available)
  const reloadAll = () => {
    orders.reload()
    menu.reload()
    users.reload()
  }
  const refreshing = orders.refreshing || menu.refreshing || users.refreshing
  const count = (n: number) => n.toLocaleString(config.locale)

  return (
    <DashboardPage>
      <PageHeader
        eyebrow="Administration"
        title="Restaurant overview"
        description="Live figures from the order, menu and user services."
        actions={
          <Button variant="secondary" onClick={reloadAll} loading={refreshing} icon={<RefreshCw className="size-4" aria-hidden="true" />}>
            Refresh
          </Button>
        }
      />

      {/* KPI row */}
      <div className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatTile icon={ClipboardList} label="Orders" loading={orders.loading} value={count(stats.total)} detail={`${count(stats.active)} in progress`} />
        <StatTile
          icon={Banknote}
          label="Order value"
          loading={orders.loading}
          value={formatCompactCurrency(stats.revenue)}
          detail="All orders except cancelled"
        />
        <StatTile
          icon={UtensilsCrossed}
          label="Menu items"
          loading={menu.loading}
          value={menu.data ? count(menu.data.length) : '—'}
          detail={menu.data ? `${soldOut.length} sold out` : menu.error?.message}
        />
        <StatTile
          icon={Users}
          label="Registered users"
          loading={users.loading}
          value={users.data ? count(users.data.length) : '—'}
          detail={
            users.data
              ? `${users.data.filter((u) => u.role === 'CUSTOMER').length} customers · ${users.data.filter((u) => u.role !== 'CUSTOMER').length} team`
              : users.error?.message
          }
        />
      </div>

      {orders.error && !orders.data ? (
        <div className="mt-8">
          <ErrorState error={orders.error} onRetry={orders.reload} title="Order data couldn't be loaded" />
        </div>
      ) : orders.loading ? (
        <div className="mt-8 grid grid-cols-1 gap-6 lg:grid-cols-2">
          <Skeleton className="h-72 rounded-3xl" />
          <Skeleton className="h-72 rounded-3xl" />
        </div>
      ) : stats.total === 0 ? (
        <div className="mt-8">
          <EmptyState
            icon={ClipboardList}
            title="No orders yet"
            description="Charts appear here once customers start placing orders."
          />
        </div>
      ) : (
        <>
          {orders.error && (
            <InlineAlert tone="warning" className="mt-6">
              Refresh failed: {orders.error.message}
            </InlineAlert>
          )}
          <div className="mt-8 grid grid-cols-1 gap-6 lg:grid-cols-2">
            <ChartCard title="Orders by channel" description={`${pluralize(stats.total, 'order')} in total`} data={stats.byChannel} format={(v) => count(v)}>
              <HorizontalBars data={stats.byChannel} format={(v) => count(v)} />
            </ChartCard>
            <ChartCard title="Orders by status" description="Where every order currently sits" data={stats.byStatus} format={(v) => count(v)}>
              <HorizontalBars data={stats.byStatus} format={(v) => count(v)} />
            </ChartCard>
          </div>
          <div className="mt-6">
            <ChartCard
              title="Order value, last 7 days"
              description="Sum of order totals by the day the order was placed, excluding cancelled orders"
              data={stats.week}
              format={formatCurrency}
            >
              <TimeColumns data={stats.week} format={formatCurrency} compact={formatCompactCurrency} />
            </ChartCard>
          </div>
        </>
      )}

      <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
        <section aria-labelledby="recent-title" className="rounded-3xl border border-cream-300/80 bg-cream-50 p-5 shadow-card sm:p-6">
          <div className="flex items-center justify-between">
            <h2 id="recent-title" className="font-display text-lg font-semibold text-ink-900">
              Recent orders
            </h2>
            <Link to="/kitchen/orders" className="inline-flex items-center gap-1 text-sm font-semibold text-ember-700 hover:underline">
              All orders <ArrowRight className="size-4" aria-hidden="true" />
            </Link>
          </div>
          {orders.loading ? (
            <Skeleton className="mt-4 h-48" />
          ) : stats.recent.length === 0 ? (
            <p className="mt-4 rounded-2xl border border-dashed border-cream-300 p-6 text-center text-sm text-ink-500">No orders yet.</p>
          ) : (
            <ul className="mt-3 divide-y divide-cream-200">
              {stats.recent.map((order) => (
                <li key={order.id} className="flex flex-wrap items-center gap-x-3 gap-y-2 py-3">
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-bold text-ink-900">
                      #{order.id} · {order.customerUsername}
                    </p>
                    <p className="text-xs text-ink-500">{formatRelative(order.createdAt)}</p>
                  </div>
                  <ChannelBadge channel={order.channel} />
                  <StatusBadge status={order.status} channel={order.channel} />
                  <span className="w-24 text-right text-sm font-bold tabular-nums">{formatCurrency(order.totalAmount)}</span>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section aria-labelledby="soldout-title" className="rounded-3xl bg-ink-900 p-5 text-cream-50 sm:p-6">
          <div className="flex items-center justify-between">
            <h2 id="soldout-title" className="font-display text-lg font-semibold">
              Sold out now
            </h2>
            <Link to="/admin/menu?availability=unavailable" className="inline-flex items-center gap-1 text-sm font-semibold text-ember-300 hover:underline">
              Manage <ArrowRight className="size-4" aria-hidden="true" />
            </Link>
          </div>
          {menu.loading ? (
            <Skeleton className="mt-4 h-32" />
          ) : menu.error ? (
            <p className="mt-4 text-sm text-ink-300">{menu.error.message}</p>
          ) : soldOut.length === 0 ? (
            <p className="mt-4 flex items-center gap-2 text-sm text-ink-300">
              <ChefHat className="size-4 text-ember-400" aria-hidden="true" />
              Every dish is available.
            </p>
          ) : (
            <ul className="mt-4 space-y-2">
              {soldOut.map((item) => (
                <li key={item.id} className="flex items-center gap-2 rounded-xl bg-ink-800 px-3 py-2 text-sm">
                  <Ban className="size-4 shrink-0 text-chili-400" aria-hidden="true" />
                  <span className="truncate font-semibold">{item.name}</span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </DashboardPage>
  )
}

function StatTile({
  icon: Icon,
  label,
  value,
  detail,
  loading,
}: {
  icon: LucideIcon
  label: string
  value: string
  detail?: string
  loading: boolean
}) {
  return (
    <div className="rounded-3xl border border-cream-300/80 bg-cream-50 p-5 shadow-card">
      <div className="flex items-center justify-between">
        <p className="text-sm font-semibold text-ink-600">{label}</p>
        <span className="flex size-9 items-center justify-center rounded-xl bg-ember-50 text-ember-600">
          <Icon className="size-4.5" aria-hidden="true" />
        </span>
      </div>
      {loading ? (
        <Skeleton className="mt-3 h-9 w-24" />
      ) : (
        <p className="mt-2 text-3xl font-bold tracking-tight text-ink-900">{value}</p>
      )}
      {detail && !loading && <p className="mt-1 truncate text-xs text-ink-500">{detail}</p>}
    </div>
  )
}
