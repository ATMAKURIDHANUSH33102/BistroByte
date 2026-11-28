import { zodResolver } from '@hookform/resolvers/zod'
import { ArrowRight, MapPinned, Search } from 'lucide-react'
import { useMemo, useState } from 'react'
import { useForm } from 'react-hook-form'
import { Link, useNavigate } from 'react-router-dom'
import { z } from 'zod'
import { isApiError } from '../../api/errors'
import { orderApi } from '../../api/orderApi'
import { ChannelBadge, StatusBadge } from '../../components/ui/Badge'
import { PageHeader } from '../../components/ui/Brand'
import { Button } from '../../components/ui/Button'
import { ErrorState, InlineAlert, Skeleton } from '../../components/ui/Feedback'
import { TextField } from '../../components/ui/Field'
import { useApiQuery } from '../../hooks/useApiQuery'
import { useDocumentTitle } from '../../hooks/useDocumentTitle'
import { formatRelative } from '../../utils/format'
import { isActiveStatus } from '../../utils/orderWorkflow'
import { sortNewestFirst } from '../../utils/orders'

const schema = z.object({
  orderNumber: z.string().trim().min(1, 'Enter your order number').max(64, 'That order number is too long'),
})
type LookupValues = z.infer<typeof schema>

export default function TrackLookupPage() {
  useDocumentTitle('Track an order')
  const navigate = useNavigate()
  const [lookupError, setLookupError] = useState<string | null>(null)
  const orders = useApiQuery((signal) => orderApi.list({}, signal), [])
  const active = useMemo(() => sortNewestFirst((orders.data ?? []).filter((o) => isActiveStatus(o.status))), [orders.data])

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LookupValues>({ resolver: zodResolver(schema), defaultValues: { orderNumber: '' } })

  // GET /api/orders/number/{orderNumber} enforces ownership, then we track by the real id.
  const onSubmit = handleSubmit(async ({ orderNumber }) => {
    setLookupError(null)
    try {
      const order = await orderApi.getByNumber(orderNumber)
      navigate(`/track/${order.id}`)
    } catch (error) {
      if (isApiError(error) && error.kind === 'forbidden') setLookupError("That order number doesn't belong to your account.")
      else if (isApiError(error) && error.kind === 'not-found') setLookupError("We couldn't find an order with that number. Check it and try again.")
      else setLookupError(isApiError(error) ? error.message : 'Lookup failed. Please try again.')
    }
  })

  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6 lg:py-14">
      <PageHeader
        eyebrow="Order tracking"
        title="Where's my order?"
        description="Enter the order number from your confirmation, or pick one of your active orders below."
      />

      <form onSubmit={onSubmit} noValidate className="mt-8 rounded-3xl border border-cream-300/80 bg-cream-50 p-6 shadow-card">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-start">
          <div className="flex-1">
            <TextField
              label="Order number"
              placeholder="ORD-…"
              autoCapitalize="characters"
              spellCheck={false}
              icon={<Search className="size-4" aria-hidden="true" />}
              error={errors.orderNumber?.message}
              {...register('orderNumber')}
            />
          </div>
          <Button type="submit" size="md" className="sm:mt-7" loading={isSubmitting} icon={<MapPinned className="size-4" aria-hidden="true" />}>
            Track
          </Button>
        </div>
        {lookupError && <InlineAlert className="mt-4">{lookupError}</InlineAlert>}
      </form>

      <section aria-labelledby="active-title" className="mt-10">
        <h2 id="active-title" className="font-display text-2xl font-semibold text-ink-900">
          Your active orders
        </h2>
        <div className="mt-4">
          {orders.loading ? (
            <div className="space-y-3">
              <Skeleton className="h-20 rounded-2xl" />
              <Skeleton className="h-20 rounded-2xl" />
            </div>
          ) : orders.error ? (
            <ErrorState error={orders.error} onRetry={orders.reload} compact />
          ) : active.length === 0 ? (
            <p className="rounded-2xl border border-dashed border-cream-300 p-6 text-center text-sm text-ink-500">
              You have no orders in progress.{' '}
              <Link to="/orders" className="font-bold text-ember-700 hover:underline">
                See past orders
              </Link>
            </p>
          ) : (
            <ul className="space-y-3">
              {active.map((order) => (
                <li key={order.id}>
                  <Link
                    to={`/track/${order.id}`}
                    className="flex flex-wrap items-center gap-3 rounded-2xl border border-cream-300/80 bg-cream-50 p-4 shadow-card transition hover:shadow-lift"
                  >
                    <div className="min-w-0 flex-1">
                      <p className="font-mono text-sm font-bold break-all text-ink-900">{order.orderNumber}</p>
                      <p className="text-xs text-ink-500">Placed {formatRelative(order.createdAt)}</p>
                    </div>
                    <ChannelBadge channel={order.channel} />
                    <StatusBadge status={order.status} channel={order.channel} />
                    <ArrowRight className="size-4 text-ink-400" aria-hidden="true" />
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>
    </div>
  )
}
