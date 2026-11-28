import { Ban, Clock3, Plus } from 'lucide-react'
import type { MenuItem } from '../types/api'
import { CATEGORY_LABELS, cn, formatCurrency } from '../utils/format'
import { DishImage } from './ui/Brand'
import { Button } from './ui/Button'
import { QuantityStepper } from './ui/Controls'

interface MenuCardProps {
  item: MenuItem
  /** Quantity already in the cart. */
  inCart: number
  /** Whether this viewer can order (guests and customers). */
  canOrder: boolean
  onAdd: (item: MenuItem) => void
  onQuantityChange: (item: MenuItem, quantity: number) => void
  onRemove: (item: MenuItem) => void
}

export function MenuCard({ item, inCart, canOrder, onAdd, onQuantityChange, onRemove }: MenuCardProps) {
  const soldOut = !item.available
  return (
    <article
      className={cn(
        'group flex flex-col overflow-hidden rounded-3xl border border-cream-300/80 bg-cream-50 shadow-card transition duration-300',
        soldOut ? 'opacity-90' : 'hover:-translate-y-0.5 hover:shadow-lift',
      )}
    >
      <div className="relative aspect-[4/3] overflow-hidden bg-cream-200">
        <DishImage
          name={item.name}
          category={item.category}
          className={cn('size-full transition duration-500', soldOut ? 'grayscale-[70%]' : 'group-hover:scale-[1.04]')}
        />
        <div className="absolute inset-x-3 top-3 flex items-start justify-between gap-2">
          <span className="rounded-full bg-cream-50/95 px-2.5 py-1 text-xs font-bold text-ink-800 shadow-sm backdrop-blur">
            {CATEGORY_LABELS[item.category]}
          </span>
          {soldOut && (
            <span className="inline-flex items-center gap-1 rounded-full bg-ink-900/90 px-2.5 py-1 text-xs font-bold text-cream-50">
              <Ban className="size-3.5" aria-hidden="true" />
              Sold out
            </span>
          )}
        </div>
      </div>

      <div className="flex flex-1 flex-col p-5">
        <div className="flex items-start justify-between gap-3">
          <h3 className="font-display text-xl leading-snug font-semibold text-ink-900">{item.name}</h3>
          <p className="shrink-0 pt-0.5 text-lg font-bold text-ink-900 tabular-nums">{formatCurrency(item.price)}</p>
        </div>
        {item.description && <p className="mt-2 line-clamp-3 text-sm leading-relaxed text-ink-500">{item.description}</p>}

        <div className="mt-auto flex items-center justify-between gap-3 pt-5">
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-ink-500">
            <Clock3 className="size-3.5" aria-hidden="true" />
            ~{item.preparationTime} min prep
          </span>

          {canOrder &&
            (soldOut ? (
              <span className="text-sm font-semibold text-ink-400">Unavailable</span>
            ) : inCart > 0 ? (
              <div className="flex items-center gap-2">
                <QuantityStepper
                  size="sm"
                  label={item.name}
                  value={inCart}
                  min={0}
                  onChange={(quantity) => (quantity <= 0 ? onRemove(item) : onQuantityChange(item, quantity))}
                />
              </div>
            ) : (
              <Button size="sm" onClick={() => onAdd(item)} icon={<Plus className="size-4" aria-hidden="true" />} aria-label={`Add ${item.name} to cart`}>
                Add
              </Button>
            ))}
        </div>
      </div>
    </article>
  )
}

export function MenuCardSkeleton() {
  return (
    <div className="overflow-hidden rounded-3xl border border-cream-300/80 bg-cream-50">
      <div className="skeleton aspect-[4/3]" />
      <div className="space-y-3 p-5">
        <div className="skeleton h-6 w-2/3 rounded-lg" />
        <div className="skeleton h-4 w-full rounded-lg" />
        <div className="skeleton h-4 w-4/5 rounded-lg" />
        <div className="flex justify-between pt-3">
          <div className="skeleton h-4 w-24 rounded-lg" />
          <div className="skeleton h-9 w-20 rounded-full" />
        </div>
      </div>
    </div>
  )
}
