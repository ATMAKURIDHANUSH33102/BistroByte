import { ArrowLeft, ArrowRight, Ban, Info, LogIn, RefreshCw, ShoppingBag, Trash2 } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { menuApi } from '../../api/menuApi'
import { DishImage, PageHeader } from '../../components/ui/Brand'
import { Button, ButtonLink, IconButton } from '../../components/ui/Button'
import { QuantityStepper } from '../../components/ui/Controls'
import { EmptyState, InlineAlert } from '../../components/ui/Feedback'
import { ConfirmDialog } from '../../components/ui/Modal'
import { useAuth } from '../../context/AuthContext'
import { useCart } from '../../context/CartContext'
import { MAX_LINE_QUANTITY } from '../../context/cartReducer'
import { useApiQuery } from '../../hooks/useApiQuery'
import { useDocumentTitle } from '../../hooks/useDocumentTitle'
import { CATEGORY_LABELS, cn, formatCurrency, pluralize } from '../../utils/format'

export default function CartPage() {
  useDocumentTitle('Your cart')
  const { user } = useAuth()
  const cart = useCart()
  const [confirmClear, setConfirmClear] = useState(false)

  // Re-validate prices and availability against the live menu whenever the cart opens.
  const menu = useApiQuery((signal) => menuApi.list({}, signal), [], { enabled: cart.lines.length > 0 })
  const { sync } = cart
  useEffect(() => {
    if (menu.data) sync(menu.data, true)
  }, [menu.data, sync])

  const isOperator = user !== null && user.role !== 'CUSTOMER'
  const checking = menu.loading || menu.refreshing
  const canCheckout = cart.lines.length > 0 && cart.blocked.length === 0 && !checking && !isOperator

  if (cart.lines.length === 0) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16 sm:px-6">
        <EmptyState
          icon={ShoppingBag}
          title="Your cart is empty"
          description="Browse the menu and add a few favourites — they'll wait for you here."
          action={
            <ButtonLink to="/menu" icon={<ArrowLeft className="size-4" aria-hidden="true" />}>
              Explore the menu
            </ButtonLink>
          }
        />
      </div>
    )
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8 lg:py-14">
      <PageHeader
        eyebrow="Your order"
        title="Cart"
        description={`${pluralize(cart.itemCount, 'item')} ready to go. Prices are re-checked against the live menu.`}
        actions={
          <>
            <Button
              variant="secondary"
              size="sm"
              onClick={menu.reload}
              loading={checking}
              icon={<RefreshCw className="size-4" aria-hidden="true" />}
            >
              Re-check prices
            </Button>
            <Button variant="ghost" size="sm" onClick={() => setConfirmClear(true)} icon={<Trash2 className="size-4" aria-hidden="true" />}>
              Clear cart
            </Button>
          </>
        }
      />

      <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-[minmax(0,1fr)_380px] lg:items-start">
        <section aria-label="Cart items" className="space-y-4">
          {menu.error && (
            <InlineAlert tone="warning" title="We couldn't re-check the menu">
              {menu.error.message} Prices shown are from when you added each dish; the restaurant confirms the final total.
            </InlineAlert>
          )}
          {cart.blocked.length > 0 && (
            <InlineAlert title="Some dishes can't be ordered right now">
              Remove the items marked below to continue to checkout.
            </InlineAlert>
          )}

          <ul className="space-y-4">
            {cart.lines.map((line) => {
              const blocked = !line.available || line.missing
              return (
                <li
                  key={line.menuItemId}
                  className={cn(
                    'flex gap-4 rounded-3xl border bg-cream-50 p-4 shadow-card sm:p-5',
                    blocked ? 'border-chili-100 ring-1 ring-chili-100' : 'border-cream-300/80',
                  )}
                >
                  <DishImage
                    name={line.name}
                    category={line.category}
                    width={240}
                    height={240}
                    className={cn('size-20 shrink-0 rounded-2xl sm:size-24', blocked && 'grayscale')}
                  />
                  <div className="flex min-w-0 flex-1 flex-col gap-3 sm:flex-row sm:items-center">
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-bold text-ember-700">{CATEGORY_LABELS[line.category]}</p>
                      <h3 className="truncate font-display text-lg font-semibold text-ink-900">{line.name}</h3>
                      <p className="text-sm text-ink-500 tabular-nums">{formatCurrency(line.unitPrice)} each</p>
                      {blocked && (
                        <p className="mt-1 inline-flex items-center gap-1.5 text-sm font-semibold text-chili-600">
                          <Ban className="size-4" aria-hidden="true" />
                          {line.missing ? 'No longer on the menu' : 'Sold out right now'}
                        </p>
                      )}
                    </div>
                    <div className="flex items-center justify-between gap-3 sm:justify-end">
                      {!blocked && (
                        <QuantityStepper
                          label={line.name}
                          value={line.quantity}
                          max={MAX_LINE_QUANTITY}
                          onChange={(q) => cart.setQuantity(line.menuItemId, q)}
                        />
                      )}
                      <p className="w-24 text-right font-bold text-ink-900 tabular-nums">
                        {blocked ? '—' : formatCurrency(line.unitPrice * line.quantity)}
                      </p>
                      <IconButton label={`Remove ${line.name} from cart`} onClick={() => cart.remove(line.menuItemId)}>
                        <Trash2 className="size-4.5" aria-hidden="true" />
                      </IconButton>
                    </div>
                  </div>
                </li>
              )
            })}
          </ul>

          <Link to="/menu" className="inline-flex items-center gap-1.5 text-sm font-semibold text-ember-700 hover:underline">
            <ArrowLeft className="size-4" aria-hidden="true" />
            Keep browsing
          </Link>
        </section>

        <aside aria-label="Order summary" className="rounded-3xl border border-cream-300/80 bg-cream-50 p-6 shadow-card lg:sticky lg:top-24">
          <h2 className="font-display text-2xl font-semibold text-ink-900">Summary</h2>
          <dl className="mt-5 space-y-3 text-sm">
            <div className="flex justify-between">
              <dt className="text-ink-600">Items</dt>
              <dd className="font-semibold tabular-nums">{cart.itemCount}</dd>
            </div>
            <div className="flex justify-between border-t border-cream-200 pt-3">
              <dt className="font-semibold text-ink-800">Estimated total</dt>
              <dd className="text-xl font-bold text-ink-900 tabular-nums">{formatCurrency(cart.estimatedTotal)}</dd>
            </div>
          </dl>
          <p className="mt-4 flex gap-2 rounded-2xl bg-cream-200/70 p-3 text-xs leading-relaxed text-ink-600">
            <Info className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
            This is an estimate from current menu prices. The restaurant calculates the final total when your order is placed.
          </p>

          <div className="mt-6">
            {isOperator ? (
              <InlineAlert tone="info">Ordering is available to customer accounts only.</InlineAlert>
            ) : user ? (
              canCheckout ? (
                <ButtonLink to="/checkout" size="lg" className="w-full flex-row-reverse" icon={<ArrowRight className="size-4.5" aria-hidden="true" />}>
                  Checkout
                </ButtonLink>
              ) : (
                <Button size="lg" className="w-full" disabled loading={checking}>
                  {checking ? 'Checking the menu…' : 'Resolve items to continue'}
                </Button>
              )
            ) : (
              <ButtonLink
                to="/login"
                state={{ from: '/checkout' }}
                size="lg"
                className="w-full"
                icon={<LogIn className="size-4.5" aria-hidden="true" />}
              >
                Sign in to checkout
              </ButtonLink>
            )}
          </div>
        </aside>
      </div>

      <ConfirmDialog
        open={confirmClear}
        title="Clear your cart?"
        description="All dishes will be removed from your cart. This can't be undone."
        confirmLabel="Clear cart"
        onConfirm={() => {
          cart.clear()
          setConfirmClear(false)
        }}
        onClose={() => setConfirmClear(false)}
      />
    </div>
  )
}
