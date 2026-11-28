import { ArrowRight, Info, RefreshCw, Search, SearchX, ShoppingBag, UtensilsCrossed, X } from 'lucide-react'
import { useEffect, useMemo } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { menuApi } from '../../api/menuApi'
import { MenuCard, MenuCardSkeleton } from '../../components/MenuCard'
import { PageHeader } from '../../components/ui/Brand'
import { Button } from '../../components/ui/Button'
import { FilterChips, type ChipOption } from '../../components/ui/Controls'
import { EmptyState, ErrorState, InlineAlert } from '../../components/ui/Feedback'
import { SelectField, TextField } from '../../components/ui/Field'
import { useAuth } from '../../context/AuthContext'
import { ROLE_HOME } from '../../utils/redirect'
import { useCart } from '../../context/CartContext'
import { useToast } from '../../context/ToastContext'
import { useApiQuery } from '../../hooks/useApiQuery'
import { useDocumentTitle } from '../../hooks/useDocumentTitle'
import { CATEGORIES, type Category, type MenuItem } from '../../types/api'
import { CATEGORY_LABELS, cn, formatCurrency, pluralize } from '../../utils/format'

type AvailabilityFilter = 'all' | 'available' | 'unavailable'
type SortKey = 'default' | 'price-asc' | 'price-desc' | 'prep'

const CATEGORY_OPTIONS: ChipOption<Category | 'ALL'>[] = [
  { value: 'ALL', label: 'Everything' },
  ...CATEGORIES.map((c) => ({ value: c, label: CATEGORY_LABELS[c] })),
]

function readCategory(value: string | null): Category | 'ALL' {
  return value && (CATEGORIES as readonly string[]).includes(value) ? (value as Category) : 'ALL'
}

function readAvailability(value: string | null): AvailabilityFilter {
  return value === 'available' || value === 'unavailable' ? value : 'all'
}

function readSort(value: string | null): SortKey {
  return value === 'price-asc' || value === 'price-desc' || value === 'prep' ? value : 'default'
}

export default function MenuPage() {
  useDocumentTitle('Menu')
  const { user } = useAuth()
  const cart = useCart()
  const { notify } = useToast()
  const [params, setParams] = useSearchParams()

  const category = readCategory(params.get('category'))
  const availability = readAvailability(params.get('availability'))
  const sort = readSort(params.get('sort'))
  const search = params.get('q') ?? ''

  const canOrder = !user || user.role === 'CUSTOMER'

  // Category and availability are filtered by the Menu Service (GET /api/menu?category=&available=).
  const menu = useApiQuery(
    (signal) =>
      menuApi.list(
        {
          category: category === 'ALL' ? undefined : category,
          available: availability === 'all' ? undefined : availability === 'available',
        },
        signal,
      ),
    [category, availability],
  )

  // Keep cart prices and availability in step with what the backend just returned.
  const { sync } = cart
  useEffect(() => {
    if (menu.data) sync(menu.data, category === 'ALL' && availability === 'all')
  }, [menu.data, category, availability, sync])

  // Name/description search and sorting happen in the browser — the API has no search endpoint.
  const visible = useMemo(() => {
    const needle = search.trim().toLowerCase()
    const filtered = (menu.data ?? []).filter(
      (item) => !needle || item.name.toLowerCase().includes(needle) || (item.description ?? '').toLowerCase().includes(needle),
    )
    const sorted = [...filtered]
    if (sort === 'price-asc') sorted.sort((a, b) => a.price - b.price)
    else if (sort === 'price-desc') sorted.sort((a, b) => b.price - a.price)
    else if (sort === 'prep') sorted.sort((a, b) => a.preparationTime - b.preparationTime)
    else sorted.sort((a, b) => Number(b.available) - Number(a.available) || a.id - b.id)
    return sorted
  }, [menu.data, search, sort])

  const update = (key: string, value: string | null) => {
    setParams(
      (prev) => {
        const next = new URLSearchParams(prev)
        if (value === null || value === '' || value === 'ALL' || value === 'all' || value === 'default') next.delete(key)
        else next.set(key, value)
        return next
      },
      { replace: true },
    )
  }

  const filtersActive = category !== 'ALL' || availability !== 'all' || search !== '' || sort !== 'default'

  const handleAdd = (item: MenuItem) => {
    cart.add(item)
    notify({ tone: 'success', title: `${item.name} added`, description: `${formatCurrency(item.price)} · view your cart any time`, duration: 2500 })
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8 lg:py-14">
      <PageHeader
        eyebrow="The BistroByte menu"
        title="What are you in the mood for?"
        description="Prices and availability come straight from the kitchen's menu service. Sold-out dishes stay visible so you know what's coming back."
        actions={
          <Button
            variant="secondary"
            onClick={menu.reload}
            loading={menu.refreshing}
            icon={<RefreshCw className="size-4" aria-hidden="true" />}
          >
            Refresh
          </Button>
        }
      />

      {!canOrder && user && (
        <InlineAlert tone="info" className="mt-6" title="Viewing as staff">
          Ordering is available to customer accounts. Manage dishes from your{' '}
          <Link className="font-bold underline" to={ROLE_HOME[user.role]}>
            dashboard
          </Link>
          .
        </InlineAlert>
      )}

      <div className="sticky top-16 z-20 -mx-4 mt-8 border-b border-cream-300/70 bg-cream-100/90 px-4 py-4 backdrop-blur-md sm:mx-0 sm:rounded-3xl sm:border sm:px-5">
        <div className="grid grid-cols-1 gap-3 md:grid-cols-[minmax(0,1fr)_auto_auto] md:items-end">
          <TextField
            label="Search dishes"
            labelHidden
            type="search"
            placeholder="Search by dish or ingredient"
            value={search}
            onChange={(e) => update('q', e.target.value)}
            icon={<Search className="size-4" aria-hidden="true" />}
          />
          <SelectField
            label="Availability"
            labelHidden
            value={availability}
            onChange={(e) => update('availability', e.target.value)}
          >
            <option value="all">All dishes</option>
            <option value="available">Available now</option>
            <option value="unavailable">Sold out</option>
          </SelectField>
          <SelectField label="Sort" labelHidden value={sort} onChange={(e) => update('sort', e.target.value)}>
            <option value="default">Recommended</option>
            <option value="price-asc">Price: low to high</option>
            <option value="price-desc">Price: high to low</option>
            <option value="prep">Quickest to prepare</option>
          </SelectField>
        </div>
        <div className="mt-3 flex items-center gap-3">
          <div className="min-w-0 flex-1">
            <FilterChips label="Category" options={CATEGORY_OPTIONS} value={category} onChange={(v) => update('category', v)} />
          </div>
          {filtersActive && (
            <button
              type="button"
              onClick={() => setParams({}, { replace: true })}
              className="inline-flex shrink-0 items-center gap-1 rounded-full px-2 py-1 text-sm font-semibold text-ember-700 hover:bg-ember-50"
            >
              <X className="size-4" aria-hidden="true" />
              Clear
            </button>
          )}
        </div>
      </div>

      <section aria-label="Menu items" aria-busy={menu.loading || menu.refreshing} className="mt-8">
        {menu.loading ? (
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 6 }, (_, i) => (
              <MenuCardSkeleton key={i} />
            ))}
          </div>
        ) : menu.error && !menu.data ? (
          <ErrorState error={menu.error} onRetry={menu.reload} title="We couldn't load the menu" />
        ) : (
          <>
            {menu.error && (
              <InlineAlert tone="warning" className="mb-6">
                Showing the last menu we loaded. {menu.error.message}
              </InlineAlert>
            )}
            <p className="mb-5 text-sm font-semibold text-ink-500" aria-live="polite">
              {pluralize(visible.length, 'dish', 'dishes')}
              {category !== 'ALL' && ` in ${CATEGORY_LABELS[category]}`}
            </p>
            {visible.length === 0 ? (
              (menu.data?.length ?? 0) === 0 && !filtersActive ? (
                <EmptyState
                  icon={UtensilsCrossed}
                  title="The menu is being prepared"
                  description="There are no dishes on the menu yet. Please check back soon."
                />
              ) : (
                <EmptyState
                  icon={SearchX}
                  title="Nothing matches those filters"
                  description="Try a different search or category."
                  action={
                    <Button variant="dark" onClick={() => setParams({}, { replace: true })}>
                      Clear filters
                    </Button>
                  }
                />
              )
            ) : (
              <div className={cn('grid gap-6 transition-opacity sm:grid-cols-2 lg:grid-cols-3', menu.refreshing && 'opacity-60')}>
                {visible.map((item) => (
                  <MenuCard
                    key={item.id}
                    item={item}
                    canOrder={canOrder}
                    inCart={cart.quantityOf(item.id)}
                    onAdd={handleAdd}
                    onQuantityChange={(i, q) => cart.setQuantity(i.id, q)}
                    onRemove={(i) => cart.remove(i.id)}
                  />
                ))}
              </div>
            )}
          </>
        )}
      </section>

      {canOrder && cart.itemCount > 0 && (
        <div className="pointer-events-none sticky bottom-4 z-30 mt-10 flex justify-center">
          <Link
            to="/cart"
            className="pointer-events-auto inline-flex animate-rise items-center gap-3 rounded-full bg-ink-900 py-2 pr-2 pl-5 text-sm font-semibold text-cream-50 shadow-lift transition hover:bg-ink-700"
          >
            <ShoppingBag className="size-4.5" aria-hidden="true" />
            <span>
              {pluralize(cart.itemCount, 'item')} · {formatCurrency(cart.estimatedTotal)}
              <span className="sr-only"> estimated</span>
            </span>
            <span className="inline-flex items-center gap-1 rounded-full bg-ember-600 px-4 py-2 text-white">
              View cart
              <ArrowRight className="size-4" aria-hidden="true" />
            </span>
          </Link>
        </div>
      )}

      <p className="mt-12 flex items-start gap-2 text-xs text-ink-500">
        <Info className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
        Dish photos are illustrative. Prices shown are the current menu prices; the restaurant confirms the final total when you
        place your order.
      </p>
    </div>
  )
}
