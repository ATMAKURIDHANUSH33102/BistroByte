import { Eye, Pencil, Plus, RefreshCw, Search, SearchX, Trash2, UtensilsCrossed } from 'lucide-react'
import { useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { isApiError } from '../../api/errors'
import { menuApi } from '../../api/menuApi'
import { MenuItemFormModal } from '../../components/MenuItemForm'
import { AvailabilityBadge } from '../../components/ui/Badge'
import { DishImage, PageHeader } from '../../components/ui/Brand'
import { Button, IconButton } from '../../components/ui/Button'
import { Switch } from '../../components/ui/Controls'
import { EmptyState, ErrorState, InlineAlert, Skeleton } from '../../components/ui/Feedback'
import { SelectField, TextField } from '../../components/ui/Field'
import { ConfirmDialog, Modal } from '../../components/ui/Modal'
import { useToast } from '../../context/ToastContext'
import { useApiQuery } from '../../hooks/useApiQuery'
import { useDocumentTitle } from '../../hooks/useDocumentTitle'
import { DashboardPage } from '../../layouts/DashboardLayout'
import { CATEGORIES, type Category, type MenuItem } from '../../types/api'
import { CATEGORY_LABELS, cn, formatCurrency, formatDateTime, pluralize } from '../../utils/format'

type AvailabilityFilter = '' | 'available' | 'unavailable'

export default function MenuManagementPage() {
  useDocumentTitle('Menu management')
  const { notify } = useToast()
  const [params, setParams] = useSearchParams()
  const category = (CATEGORIES as readonly string[]).includes(params.get('category') ?? '') ? (params.get('category') as Category) : undefined
  const availabilityParam = params.get('availability')
  const availability: AvailabilityFilter = availabilityParam === 'available' || availabilityParam === 'unavailable' ? availabilityParam : ''
  const [search, setSearch] = useState('')

  const [editing, setEditing] = useState<MenuItem | null>(null)
  const [formOpen, setFormOpen] = useState(false)
  const [viewing, setViewing] = useState<MenuItem | null>(null)
  const [deleting, setDeleting] = useState<MenuItem | null>(null)
  const [deleteBusy, setDeleteBusy] = useState(false)
  const [toggleId, setToggleId] = useState<number | null>(null)

  // Category / availability filters use the Menu Service query parameters.
  const menu = useApiQuery(
    (signal) => menuApi.list({ category, available: availability === '' ? undefined : availability === 'available' }, signal),
    [category, availability],
  )

  const visible = useMemo(() => {
    const needle = search.trim().toLowerCase()
    return [...(menu.data ?? [])]
      .filter((i) => !needle || i.name.toLowerCase().includes(needle) || (i.description ?? '').toLowerCase().includes(needle))
      .sort((a, b) => a.id - b.id)
  }, [menu.data, search])

  const setFilter = (key: string, value: string) =>
    setParams(
      (prev) => {
        const next = new URLSearchParams(prev)
        if (value) next.set(key, value)
        else next.delete(key)
        return next
      },
      { replace: true },
    )

  const openCreate = () => {
    setEditing(null)
    setFormOpen(true)
  }
  const openEdit = (item: MenuItem) => {
    setEditing(item)
    setFormOpen(true)
  }

  const handleSaved = (saved: MenuItem, created: boolean) => {
    setFormOpen(false)
    notify({ tone: 'success', title: created ? `${saved.name} added to the menu` : `${saved.name} updated`, description: `Menu item #${saved.id}` })
    menu.reload()
  }

  const toggleAvailability = async (item: MenuItem, available: boolean) => {
    setToggleId(item.id)
    try {
      const updated = await menuApi.setAvailability(item.id, available)
      menu.setData((list) => list?.map((i) => (i.id === updated.id ? updated : i)))
      notify({ tone: 'success', title: updated.available ? `${updated.name} is available` : `${updated.name} marked sold out` })
      menu.reload()
    } catch (error) {
      notify({ tone: 'error', title: `Couldn't update ${item.name}`, description: isApiError(error) ? error.message : undefined })
    } finally {
      setToggleId(null)
    }
  }

  const confirmDelete = async () => {
    if (!deleting) return
    setDeleteBusy(true)
    try {
      await menuApi.remove(deleting.id)
      menu.setData((list) => list?.filter((i) => i.id !== deleting.id))
      notify({ tone: 'success', title: `${deleting.name} deleted`, description: 'Existing orders keep their own copy of the dish name and price.' })
      setDeleting(null)
      menu.reload()
    } catch (error) {
      notify({ tone: 'error', title: `Couldn't delete ${deleting.name}`, description: isApiError(error) ? error.message : undefined })
    } finally {
      setDeleteBusy(false)
    }
  }

  const filtersActive = Boolean(category || availability || search)

  return (
    <DashboardPage>
      <PageHeader
        eyebrow="Administration"
        title="Menu management"
        description="Create, edit, price and remove dishes. Changes go live for customers as soon as the menu service confirms them."
        actions={
          <>
            <Button variant="secondary" onClick={menu.reload} loading={menu.refreshing} icon={<RefreshCw className="size-4" aria-hidden="true" />}>
              Refresh
            </Button>
            <Button onClick={openCreate} icon={<Plus className="size-4" aria-hidden="true" />}>
              New item
            </Button>
          </>
        }
      />

      <div className="mt-8 grid grid-cols-1 gap-3 rounded-3xl border border-cream-300/80 bg-cream-50 p-4 shadow-card md:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)_minmax(0,1fr)_auto] md:items-end">
        <TextField
          label="Search"
          type="search"
          placeholder="Name or description"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          icon={<Search className="size-4" aria-hidden="true" />}
        />
        <SelectField label="Category" value={category ?? ''} onChange={(e) => setFilter('category', e.target.value)}>
          <option value="">All categories</option>
          {CATEGORIES.map((c) => (
            <option key={c} value={c}>
              {CATEGORY_LABELS[c]}
            </option>
          ))}
        </SelectField>
        <SelectField label="Availability" value={availability} onChange={(e) => setFilter('availability', e.target.value)}>
          <option value="">Any availability</option>
          <option value="available">Available</option>
          <option value="unavailable">Sold out</option>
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

      <section aria-label="Menu items" aria-busy={menu.loading || menu.refreshing} className="mt-6">
        {menu.loading ? (
          <div className="space-y-3">
            {Array.from({ length: 5 }, (_, i) => (
              <Skeleton key={i} className="h-20 rounded-2xl" />
            ))}
          </div>
        ) : menu.error && !menu.data ? (
          <ErrorState error={menu.error} onRetry={menu.reload} title="The menu couldn't be loaded" />
        ) : visible.length === 0 ? (
          filtersActive ? (
            <EmptyState icon={SearchX} title="No dishes match" description="Try a different search or filter." />
          ) : (
            <EmptyState
              icon={UtensilsCrossed}
              title="The menu is empty"
              description="Add your first dish to open the menu to customers."
              action={
                <Button onClick={openCreate} icon={<Plus className="size-4" aria-hidden="true" />}>
                  New item
                </Button>
              }
            />
          )
        ) : (
          <>
            {menu.error && (
              <InlineAlert tone="warning" className="mb-4">
                Refresh failed: {menu.error.message}
              </InlineAlert>
            )}
            <p className="mb-3 text-sm font-semibold text-ink-500">{pluralize(visible.length, 'dish', 'dishes')}</p>
            <ul className={cn('overflow-hidden rounded-3xl border border-cream-300/80 bg-cream-50 shadow-card', menu.refreshing && 'opacity-70')}>
              {visible.map((item) => (
                <li
                  key={item.id}
                  className="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-x-4 gap-y-3 border-b border-cream-200 px-4 py-4 last:border-b-0 sm:px-5 lg:grid-cols-[auto_minmax(0,2.4fr)_minmax(0,1fr)_minmax(0,0.8fr)_minmax(0,0.7fr)_auto_auto]"
                >
                  <DishImage name={item.name} category={item.category} width={140} height={140} className="size-14 shrink-0 rounded-xl" />
                  <div className="min-w-0">
                    <p className="truncate font-semibold text-ink-900">
                      {item.name} <span className="font-normal text-ink-400">#{item.id}</span>
                    </p>
                    <p className="truncate text-xs text-ink-500">{item.description || 'No description'}</p>
                  </div>
                  <p className="col-start-2 text-sm text-ink-600 lg:col-start-auto">{CATEGORY_LABELS[item.category]}</p>
                  <p className="col-start-2 font-bold tabular-nums lg:col-start-auto">{formatCurrency(item.price)}</p>
                  <p className="col-start-2 text-sm text-ink-600 lg:col-start-auto">{item.preparationTime} min</p>
                  <div className="col-start-2 flex items-center gap-2 lg:col-start-auto">
                    <Switch
                      checked={item.available}
                      busy={toggleId === item.id}
                      label={`${item.name} available`}
                      onChange={(value) => void toggleAvailability(item, value)}
                    />
                    <span className="w-20">
                      <AvailabilityBadge available={item.available} />
                    </span>
                  </div>
                  <div className="col-start-2 flex gap-1 lg:col-start-auto">
                    <IconButton label={`View ${item.name}`} onClick={() => setViewing(item)}>
                      <Eye className="size-4.5" aria-hidden="true" />
                    </IconButton>
                    <IconButton label={`Edit ${item.name}`} onClick={() => openEdit(item)}>
                      <Pencil className="size-4.5" aria-hidden="true" />
                    </IconButton>
                    <IconButton label={`Delete ${item.name}`} className="hover:bg-chili-50 hover:text-chili-600" onClick={() => setDeleting(item)}>
                      <Trash2 className="size-4.5" aria-hidden="true" />
                    </IconButton>
                  </div>
                </li>
              ))}
            </ul>
          </>
        )}
      </section>

      {formOpen && <MenuItemFormModal key={editing?.id ?? 'new'} item={editing} onClose={() => setFormOpen(false)} onSaved={handleSaved} />}

      <Modal
        open={viewing !== null}
        onClose={() => setViewing(null)}
        title={viewing?.name ?? 'Menu item'}
        description={viewing ? `Menu item #${viewing.id}` : undefined}
        footer={
          viewing && (
            <>
              <Button variant="secondary" onClick={() => setViewing(null)}>
                Close
              </Button>
              <Button
                onClick={() => {
                  const item = viewing
                  setViewing(null)
                  openEdit(item)
                }}
                icon={<Pencil className="size-4" aria-hidden="true" />}
              >
                Edit
              </Button>
            </>
          )
        }
      >
        {viewing && (
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-[200px_minmax(0,1fr)]">
            <DishImage name={viewing.name} category={viewing.category} width={400} height={400} className="aspect-square w-full rounded-2xl" />
            <dl className="space-y-3 text-sm">
              <div>
                <dt className="text-ink-500">Description</dt>
                <dd className="mt-0.5 text-ink-800">{viewing.description || '—'}</dd>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <dt className="text-ink-500">Category</dt>
                  <dd className="font-semibold">{CATEGORY_LABELS[viewing.category]}</dd>
                </div>
                <div>
                  <dt className="text-ink-500">Price</dt>
                  <dd className="font-semibold tabular-nums">{formatCurrency(viewing.price)}</dd>
                </div>
                <div>
                  <dt className="text-ink-500">Preparation</dt>
                  <dd className="font-semibold">{viewing.preparationTime} min</dd>
                </div>
                <div>
                  <dt className="text-ink-500">Availability</dt>
                  <dd className="mt-0.5">
                    <AvailabilityBadge available={viewing.available} />
                  </dd>
                </div>
                <div>
                  <dt className="text-ink-500">Created</dt>
                  <dd className="font-semibold">{formatDateTime(viewing.createdAt)}</dd>
                </div>
                <div>
                  <dt className="text-ink-500">Updated</dt>
                  <dd className="font-semibold">{formatDateTime(viewing.updatedAt)}</dd>
                </div>
              </div>
            </dl>
          </div>
        )}
      </Modal>

      <ConfirmDialog
        open={deleting !== null}
        title={`Delete ${deleting?.name ?? 'this item'}?`}
        description={
          <>
            The dish will be removed from the menu permanently (DELETE /api/menu/{deleting?.id}). Past orders keep their recorded name and
            price. To hide it temporarily, mark it sold out instead.
          </>
        }
        confirmLabel="Delete dish"
        cancelLabel="Keep dish"
        loading={deleteBusy}
        onConfirm={confirmDelete}
        onClose={() => setDeleting(null)}
      />
    </DashboardPage>
  )
}
