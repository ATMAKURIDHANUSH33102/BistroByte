import { RefreshCw, Search, UtensilsCrossed } from 'lucide-react'
import { useMemo, useState } from 'react'
import { isApiError } from '../../api/errors'
import { menuApi } from '../../api/menuApi'
import { AvailabilityBadge } from '../../components/ui/Badge'
import { DishImage, PageHeader } from '../../components/ui/Brand'
import { Button } from '../../components/ui/Button'
import { Switch } from '../../components/ui/Controls'
import { EmptyState, ErrorState, Skeleton } from '../../components/ui/Feedback'
import { TextField } from '../../components/ui/Field'
import { useToast } from '../../context/ToastContext'
import { useApiQuery } from '../../hooks/useApiQuery'
import { useDocumentTitle } from '../../hooks/useDocumentTitle'
import { DashboardPage } from '../../layouts/DashboardLayout'
import { CATEGORIES, type MenuItem } from '../../types/api'
import { CATEGORY_LABELS, formatCurrency, pluralize } from '../../utils/format'

/** Staff and admins can mark dishes sold out / back on (PATCH /api/menu/{id}/availability). */
export default function AvailabilityPage() {
  useDocumentTitle('Menu availability')
  const { notify } = useToast()
  const [search, setSearch] = useState('')
  const [busyId, setBusyId] = useState<number | null>(null)
  const menu = useApiQuery((signal) => menuApi.list({}, signal), [])

  const filtered = useMemo(() => {
    const needle = search.trim().toLowerCase()
    return (menu.data ?? []).filter((item) => !needle || item.name.toLowerCase().includes(needle))
  }, [menu.data, search])

  const soldOut = (menu.data ?? []).filter((i) => !i.available).length

  const toggle = async (item: MenuItem, available: boolean) => {
    setBusyId(item.id)
    try {
      const updated = await menuApi.setAvailability(item.id, available)
      menu.setData((list) => list?.map((i) => (i.id === updated.id ? updated : i)))
      notify({
        tone: 'success',
        title: updated.available ? `${updated.name} is back on` : `${updated.name} marked sold out`,
        description: updated.available ? 'Customers can order it again.' : 'Customers can no longer add it to their cart.',
      })
    } catch (error) {
      notify({ tone: 'error', title: `Couldn't update ${item.name}`, description: isApiError(error) ? error.message : undefined })
    } finally {
      setBusyId(null)
    }
  }

  return (
    <DashboardPage>
      <PageHeader
        eyebrow="Kitchen"
        title="Menu availability"
        description="Mark dishes sold out the moment you run out — the change applies to new orders immediately."
        actions={
          <Button variant="secondary" onClick={menu.reload} loading={menu.refreshing} icon={<RefreshCw className="size-4" aria-hidden="true" />}>
            Refresh
          </Button>
        }
      />

      <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div className="w-full sm:max-w-sm">
          <TextField
            label="Find a dish"
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            icon={<Search className="size-4" aria-hidden="true" />}
          />
        </div>
        {menu.data && (
          <p className="text-sm font-semibold text-ink-600">
            {pluralize(menu.data.length, 'dish', 'dishes')} · <span className="text-chili-600">{soldOut} sold out</span>
          </p>
        )}
      </div>

      <div className="mt-6">
        {menu.loading ? (
          <div className="space-y-3">
            {Array.from({ length: 5 }, (_, i) => (
              <Skeleton key={i} className="h-20 rounded-2xl" />
            ))}
          </div>
        ) : menu.error && !menu.data ? (
          <ErrorState error={menu.error} onRetry={menu.reload} />
        ) : filtered.length === 0 ? (
          <EmptyState icon={UtensilsCrossed} title={search ? 'No dishes match' : 'No dishes on the menu'} />
        ) : (
          <div className="space-y-8">
            {CATEGORIES.map((category) => {
              const items = filtered.filter((i) => i.category === category)
              if (items.length === 0) return null
              return (
                <section key={category} aria-labelledby={`cat-${category}`}>
                  <h2 id={`cat-${category}`} className="mb-3 text-sm font-bold tracking-wide text-ink-500 uppercase">
                    {CATEGORY_LABELS[category]}
                  </h2>
                  <ul className="divide-y divide-cream-200 overflow-hidden rounded-3xl border border-cream-300/80 bg-cream-50 shadow-card">
                    {items.map((item) => (
                      <li key={item.id} className="flex items-center gap-4 px-4 py-3 sm:px-5">
                        <DishImage name={item.name} category={item.category} width={120} height={120} className="size-12 shrink-0 rounded-xl" />
                        <div className="min-w-0 flex-1">
                          <p className="truncate font-semibold text-ink-900">{item.name}</p>
                          <p className="text-xs text-ink-500">
                            #{item.id} · {formatCurrency(item.price)}
                          </p>
                        </div>
                        <div className="hidden sm:block">
                          <AvailabilityBadge available={item.available} />
                        </div>
                        <Switch
                          checked={item.available}
                          busy={busyId === item.id}
                          label={`${item.name} available`}
                          onChange={(value) => void toggle(item, value)}
                        />
                      </li>
                    ))}
                  </ul>
                </section>
              )
            })}
          </div>
        )}
      </div>
    </DashboardPage>
  )
}
