import { zodResolver } from '@hookform/resolvers/zod'
import { ArrowLeft, Ban, ChefHat, Hash, Info, MapPin, ShieldCheck, ShoppingBag, Star } from 'lucide-react'
import { startTransition, useEffect, useState } from 'react'
import { useForm, useWatch } from 'react-hook-form'
import { Link, useNavigate } from 'react-router-dom'
import { z } from 'zod'
import { type ApiError, isApiError, toApiError } from '../../api/errors'
import { menuApi } from '../../api/menuApi'
import { orderApi } from '../../api/orderApi'
import { DishImage, PageHeader } from '../../components/ui/Brand'
import { Button, ButtonLink } from '../../components/ui/Button'
import { EmptyState, InlineAlert } from '../../components/ui/Feedback'
import { TextAreaField, TextField } from '../../components/ui/Field'
import { useCart } from '../../context/CartContext'
import { useLoyalty } from '../../context/LoyaltyContext'
import { useToast } from '../../context/ToastContext'
import { useDocumentTitle } from '../../hooks/useDocumentTitle'
import { CHEF_TYPES, ORDER_CHANNELS, type MenuItem, type OrderChannel } from '../../types/api'
import { CHANNEL_LABELS, CHEF_LABELS, cn, formatCurrency } from '../../utils/format'
import { CHANNEL_ICONS } from '../../utils/channelIcons'
import { buildCreateOrderRequest } from '../../utils/orderRequest'

const CHANNEL_COPY: Record<OrderChannel, string> = {
  DINE_IN: "You're at the restaurant — we'll bring it to your table.",
  TAKEAWAY: 'Collect from the counter once your order is ready for pickup.',
  DELIVERY: "We'll bring it to your door.",
}

// Rules mirror soa.dto.CreateOrderRequest plus OrderService's channel checks
// (table number required for DINE_IN, non-blank address for DELIVERY).
// Text columns are standard 255-character database columns.
const schema = z
  .object({
    channel: z.enum(ORDER_CHANNELS),
    chefType: z.enum(CHEF_TYPES),
    tableNumber: z.string().trim(),
    deliveryAddress: z.string().trim().max(255, 'Keep the address under 255 characters'),
    specialInstructions: z.string().trim().max(255, 'Keep instructions under 255 characters'),
  })
  .superRefine((v, ctx) => {
    if (v.channel === 'DINE_IN') {
      if (v.tableNumber === '') ctx.addIssue({ code: 'custom', path: ['tableNumber'], message: 'Table number is required for dine-in orders' })
      else if (!/^\d+$/.test(v.tableNumber) || Number(v.tableNumber) < 1 || Number(v.tableNumber) > 2_147_483_647)
        ctx.addIssue({ code: 'custom', path: ['tableNumber'], message: 'Enter a whole table number, 1 or higher' })
    }
    if (v.channel === 'DELIVERY' && v.deliveryAddress === '') {
      ctx.addIssue({ code: 'custom', path: ['deliveryAddress'], message: 'Delivery address is required for delivery orders' })
    }
  })

type CheckoutValues = z.infer<typeof schema>

type CheckState = { status: 'checking' } | { status: 'ok' } | { status: 'error'; error: ApiError }

async function checkAvailability(ids: number[]) {
  const results = await Promise.allSettled(ids.map((id) => menuApi.get(id)))
  const fresh: MenuItem[] = []
  const missing: number[] = []
  let failure: ApiError | null = null
  results.forEach((result, index) => {
    if (result.status === 'fulfilled') fresh.push(result.value)
    else {
      const error = toApiError(result.reason)
      if (error.kind === 'not-found') missing.push(ids[index]!)
      else failure ??= error
    }
  })
  return { fresh, missing, failure: failure as ApiError | null }
}

export default function CheckoutPage() {
  useDocumentTitle('Checkout')
  const cart = useCart()
  const loyalty = useLoyalty()
  const navigate = useNavigate()
  const { notify } = useToast()
  const [check, setCheck] = useState<CheckState>({ status: 'checking' })
  const [submitError, setSubmitError] = useState<ApiError | null>(null)
  const [useLoyaltyPoints, setUseLoyaltyPoints] = useState(false)
  const [customPoints, setCustomPoints] = useState<string>('')

  const {
    register,
    handleSubmit,
    control,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<CheckoutValues>({
    resolver: zodResolver(schema),
    defaultValues: { channel: 'DINE_IN', chefType: 'ANY', tableNumber: '', deliveryAddress: '', specialInstructions: '' },
  })
  const channel = useWatch({ control, name: 'channel' })
  const chefType = useWatch({ control, name: 'chefType' })

  const { lines, sync, markMissing } = cart
  const lineIds = lines.map((l) => l.menuItemId).join(',')

  const [recheckNonce, setRecheckNonce] = useState(0)

  // On entry, whenever the set of cart items changes, and on demand: re-fetch every
  // cart item from the Menu Service to confirm it still exists and is available.
  useEffect(() => {
    const ids = lineIds ? lineIds.split(',').map(Number) : []
    if (ids.length === 0) return
    let cancelled = false
    checkAvailability(ids).then(({ fresh, missing, failure }) => {
      if (cancelled) return
      sync(fresh, false)
      if (missing.length) markMissing(missing)
      setCheck(failure ? { status: 'error', error: failure } : { status: 'ok' })
    })
    return () => {
      cancelled = true
    }
  }, [lineIds, recheckNonce, sync, markMissing])

  const recheck = () => {
    setCheck({ status: 'checking' })
    setRecheckNonce((n) => n + 1)
  }

  if (lines.length === 0) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16 sm:px-6">
        <EmptyState
          icon={ShoppingBag}
          title="Nothing to check out yet"
          description="Your cart is empty. Add a few dishes from the menu first."
          action={<ButtonLink to="/menu">Explore the menu</ButtonLink>}
        />
      </div>
    )
  }

  const blocked = cart.blocked.length > 0
  const availablePoints = loyalty.balance?.points ?? 0
  const estimatedSubtotal = cart.estimatedTotal
  const maxDiscountAllowed = Math.floor(estimatedSubtotal * 0.2 * 100) / 100
  const maxPointsBySubtotal = Math.floor(maxDiscountAllowed * 10)
  const maxUsablePoints = Math.min(availablePoints, maxPointsBySubtotal)
  const parsedCustom = customPoints === '' ? maxUsablePoints : Math.max(0, Math.floor(Number(customPoints) || 0))
  const pointsToRedeem = useLoyaltyPoints ? Math.min(parsedCustom, maxUsablePoints) : 0
  const loyaltyDiscount = Math.floor(pointsToRedeem * 10) / 100
  const estimatedFinalTotal = Math.max(0, estimatedSubtotal - loyaltyDiscount)

  const onSubmit = handleSubmit(async (values) => {
    setSubmitError(null)
    if (blocked) return
    const request = buildCreateOrderRequest(
      lines.map((l) => ({ menuItemId: l.menuItemId, quantity: l.quantity })),
      {
        channel: values.channel,
        chefType: values.chefType,
        loyaltyPointsToRedeem: pointsToRedeem > 0 ? pointsToRedeem : undefined,
        tableNumber: values.channel === 'DINE_IN' ? Number(values.tableNumber) : null,
        deliveryAddress: values.deliveryAddress,
        specialInstructions: values.specialInstructions,
      },
    )
    try {
      const order = await orderApi.create(request)
      loyalty.refresh()
      notify({ tone: 'success', title: 'Order placed', description: `Order ${order.orderNumber} is with the kitchen.` })
      // One transition: the cart empties as the confirmation page appears (no empty-checkout flash).
      startTransition(() => {
        navigate(`/orders/${order.id}/confirmation`, { replace: true, state: { order } })
        cart.clear()
      })
    } catch (err) {
      const error = isApiError(err) ? err : toApiError(err)
      setSubmitError(error)
      for (const [field, message] of Object.entries(error.fieldErrors)) {
        if (field === 'tableNumber' || field === 'deliveryAddress' || field === 'specialInstructions' || field === 'channel' || field === 'chefType') {
          setError(field, { message })
        }
      }
      if (/table number/i.test(error.message)) setError('tableNumber', { message: error.message })
      if (/delivery address/i.test(error.message)) setError('deliveryAddress', { message: error.message })
      // Sold-out or removed items: refresh availability so the offending line is flagged.
      if (/sold out|no longer on the menu|menu item/i.test(error.message)) recheck()
    }
  })

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8 lg:py-14">
      <Link to="/cart" className="inline-flex items-center gap-1.5 text-sm font-semibold text-ink-600 hover:text-ink-900">
        <ArrowLeft className="size-4" aria-hidden="true" />
        Back to cart
      </Link>
      <div className="mt-4">
        <PageHeader eyebrow="Almost there" title="Checkout" description="Tell us how you'd like your order, then place it with the kitchen." />
      </div>

      <form onSubmit={onSubmit} noValidate className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-[minmax(0,1fr)_400px] lg:items-start">
        <div className="space-y-8">
          <fieldset className="rounded-3xl border border-cream-300/80 bg-cream-50 p-6 shadow-card">
            <legend className="sr-only">How would you like your order?</legend>
            <h2 className="font-display text-2xl font-semibold text-ink-900" aria-hidden="true">
              How would you like it?
            </h2>
            <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-3">
              {ORDER_CHANNELS.map((value) => {
                const Icon = CHANNEL_ICONS[value]
                const selected = channel === value
                return (
                  <label
                    key={value}
                    className={cn(
                      'relative flex cursor-pointer flex-col gap-2 rounded-2xl border-2 p-4 transition has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-ember-600',
                      selected ? 'border-ember-600 bg-ember-50' : 'border-cream-300 bg-cream-50 hover:border-ink-300',
                    )}
                  >
                    <input type="radio" value={value} className="sr-only" {...register('channel')} />
                    <span
                      className={cn(
                        'flex size-10 items-center justify-center rounded-xl',
                        selected ? 'bg-ember-600 text-white' : 'bg-cream-200 text-ink-700',
                      )}
                    >
                      <Icon className="size-5" aria-hidden="true" />
                    </span>
                    <span className="font-bold text-ink-900">{CHANNEL_LABELS[value]}</span>
                    <span className="text-xs leading-snug text-ink-500">{CHANNEL_COPY[value]}</span>
                  </label>
                )
              })}
            </div>

            <div className="mt-6 space-y-5">
              {channel === 'DINE_IN' && (
                <TextField
                  label="Table number"
                  inputMode="numeric"
                  placeholder="e.g. 5"
                  required
                  icon={<Hash className="size-4" aria-hidden="true" />}
                  hint="You'll find it on the stand at your table."
                  error={errors.tableNumber?.message}
                  className="max-w-48"
                  {...register('tableNumber')}
                />
              )}
              {channel === 'DELIVERY' && (
                <TextAreaField
                  label="Delivery address"
                  required
                  autoComplete="street-address"
                  placeholder="Flat / house number, street, area, city"
                  error={errors.deliveryAddress?.message}
                  {...register('deliveryAddress')}
                />
              )}
              {channel === 'TAKEAWAY' && (
                <p className="flex gap-2 rounded-2xl bg-cream-200/70 p-4 text-sm text-ink-700">
                  <MapPin className="mt-0.5 size-4 shrink-0 text-ember-600" aria-hidden="true" />
                  No extra details needed. Track your order and collect it from the counter when it's marked ready for pickup.
                </p>
              )}
              <TextAreaField
                label="Special instructions"
                placeholder="Allergies, spice level, cutlery… (optional)"
                hint="Optional. Shown to the kitchen with your order."
                error={errors.specialInstructions?.message}
                {...register('specialInstructions')}
              />
            </div>
          </fieldset>

          <fieldset className="rounded-3xl border border-cream-300/80 bg-cream-50 p-6 shadow-card">
            <legend className="sr-only">Chef preference</legend>
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h2 className="font-display text-2xl font-semibold text-ink-900" aria-hidden="true">
                Chef preference
              </h2>
              <span className="text-xs font-medium text-ink-500">Optional · defaults to Any Chef</span>
            </div>
            <div className="mt-4 grid grid-cols-2 gap-2.5 sm:grid-cols-3">
              {CHEF_TYPES.map((value) => {
                const selected = chefType === value
                return (
                  <label
                    key={value}
                    className={cn(
                      'relative flex cursor-pointer items-center gap-2.5 rounded-2xl border-2 px-3.5 py-3 transition has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-ember-600',
                      selected ? 'border-ember-600 bg-ember-50' : 'border-cream-300 bg-cream-50 hover:border-ink-300',
                    )}
                  >
                    <input type="radio" value={value} className="sr-only" {...register('chefType')} />
                    <span
                      className={cn(
                        'flex size-8 shrink-0 items-center justify-center rounded-xl',
                        selected ? 'bg-ember-600 text-white' : 'bg-cream-200 text-ink-700',
                      )}
                    >
                      <ChefHat className="size-4" aria-hidden="true" />
                    </span>
                    <span className="text-sm font-bold text-ink-900">{CHEF_LABELS[value]}</span>
                  </label>
                )
              })}
            </div>
          </fieldset>
        </div>

        <aside aria-label="Order summary" className="rounded-3xl border border-cream-300/80 bg-cream-50 p-6 shadow-card lg:sticky lg:top-24">
          <h2 className="font-display text-2xl font-semibold text-ink-900">Your order</h2>

          <div aria-live="polite" className="mt-3">
            {check.status === 'checking' && <p className="text-sm text-ink-500">Checking availability with the kitchen…</p>}
            {check.status === 'error' && (
              <InlineAlert tone="warning" title="Availability check incomplete">
                {check.error.message} The restaurant will still verify every item when you place the order.
              </InlineAlert>
            )}
            {blocked && (
              <InlineAlert title="Some items can't be ordered">
                Remove the dishes marked below, or{' '}
                <Link to="/cart" className="font-bold underline">
                  return to your cart
                </Link>
                .
              </InlineAlert>
            )}
          </div>

          <ul className="mt-4 divide-y divide-cream-200">
            {lines.map((line) => {
              const unavailable = !line.available || line.missing
              return (
                <li key={line.menuItemId} className="flex items-center gap-3 py-3">
                  <DishImage name={line.name} category={line.category} width={120} height={120} className="size-12 shrink-0 rounded-xl" />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold text-ink-900">
                      {line.quantity}× {line.name}
                    </p>
                    {unavailable ? (
                      <p className="flex flex-wrap items-center gap-x-2 text-xs font-semibold text-chili-600">
                        <span className="inline-flex items-center gap-1">
                          <Ban className="size-3.5" aria-hidden="true" />
                          {line.missing ? 'No longer on the menu' : 'Sold out'}
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            cart.remove(line.menuItemId)
                            setSubmitError(null)
                          }}
                          className="rounded font-bold text-ink-700 underline underline-offset-2 hover:text-ink-900"
                          aria-label={`Remove ${line.name} from order`}
                        >
                          Remove
                        </button>
                      </p>
                    ) : (
                      <p className="text-xs text-ink-500 tabular-nums">{formatCurrency(line.unitPrice)} each</p>
                    )}
                  </div>
                  <span className="text-sm font-semibold tabular-nums">{formatCurrency(line.unitPrice * line.quantity)}</span>
                </li>
              )
            })}
          </ul>

          <div className="mt-4 rounded-2xl border border-saffron-200 bg-saffron-50/70 p-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="flex items-center gap-1.5 text-sm font-bold text-ink-900">
                  <Star className="size-4 fill-saffron-500 text-saffron-600" aria-hidden="true" />
                  Use Bistro Points
                </p>
                <p className="mt-0.5 text-xs text-ink-600 tabular-nums">
                  Available: <strong className="text-ink-900">{availablePoints} points</strong>
                  {maxUsablePoints > 0 && ` · Max usable on this order: ${maxUsablePoints} pts (20%)`}
                </p>
              </div>
              {maxUsablePoints > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    setUseLoyaltyPoints((prev) => {
                      const next = !prev
                      if (next) setCustomPoints(String(maxUsablePoints))
                      return next
                    })
                  }}
                  aria-pressed={useLoyaltyPoints}
                  className={cn(
                    'shrink-0 rounded-full px-3 py-1.5 text-xs font-bold transition',
                    useLoyaltyPoints
                      ? 'bg-ink-900 text-cream-50 hover:bg-ink-700'
                      : 'border border-saffron-300 bg-cream-50 text-ink-900 hover:border-saffron-400',
                  )}
                >
                  {useLoyaltyPoints ? 'Remove points' : `Use ${maxUsablePoints} points`}
                </button>
              )}
            </div>
            {useLoyaltyPoints && maxUsablePoints > 0 && (
              <div className="mt-3 flex items-center gap-2">
                <label htmlFor="loyalty-points-input" className="text-xs font-semibold text-ink-700">
                  Points to redeem:
                </label>
                <input
                  id="loyalty-points-input"
                  type="number"
                  min={0}
                  max={maxUsablePoints}
                  step={10}
                  value={customPoints}
                  onChange={(e) => setCustomPoints(e.target.value)}
                  className="w-24 rounded-lg border border-cream-300 bg-cream-50 px-2.5 py-1 text-xs font-bold text-ink-900 tabular-nums"
                />
                <span className="text-xs text-ink-500">(100 pts = ₹10)</span>
              </div>
            )}
            {availablePoints === 0 && (
              <p className="mt-2 text-xs text-ink-500">Earn 1 point per ₹10 spent once your order is delivered.</p>
            )}
          </div>

          <div className="mt-4 space-y-2 border-t border-cream-300 pt-4">
            <div className="flex items-baseline justify-between text-sm">
              <span className="text-ink-600">Subtotal</span>
              <span className="font-semibold tabular-nums">{formatCurrency(estimatedSubtotal)}</span>
            </div>
            {loyaltyDiscount > 0 && (
              <div className="flex items-baseline justify-between text-sm text-basil-600">
                <span>Bistro Discount ({pointsToRedeem} pts)</span>
                <span className="font-semibold tabular-nums">-{formatCurrency(loyaltyDiscount)}</span>
              </div>
            )}
            <div className="flex items-baseline justify-between border-t border-cream-200 pt-2">
              <span className="text-sm font-semibold text-ink-700">Total</span>
              <span className="text-xl font-bold tabular-nums">{formatCurrency(estimatedFinalTotal)}</span>
            </div>
          </div>
          <p className="mt-3 flex gap-2 text-xs leading-relaxed text-ink-500">
            <Info className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
            The final total is calculated by the restaurant from live menu prices and shown once your order is placed.
          </p>

          {submitError && (
            <InlineAlert className="mt-5" title="Your order wasn't placed">
              {submitError.message}
            </InlineAlert>
          )}

          <Button
            type="submit"
            size="lg"
            className="mt-6 w-full"
            loading={isSubmitting}
            disabled={blocked || check.status === 'checking'}
            icon={<ShieldCheck className="size-4.5" aria-hidden="true" />}
          >
            {isSubmitting ? 'Placing your order…' : 'Place order'}
          </Button>
        </aside>
      </form>
    </div>
  )
}
