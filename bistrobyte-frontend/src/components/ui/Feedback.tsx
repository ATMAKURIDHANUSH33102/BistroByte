import { CircleAlert, Clock3, Lock, RefreshCw, SearchX, ServerCrash, ShieldAlert, WifiOff, type LucideIcon } from 'lucide-react'
import type { ReactNode } from 'react'
import { useLocation } from 'react-router-dom'
import type { ApiError, ApiErrorKind } from '../../api/errors'
import { useAuth } from '../../context/AuthContext'
import { cn } from '../../utils/format'
import { Button, ButtonLink } from './Button'

export function Skeleton({ className }: { className?: string }) {
  return <div className={cn('skeleton rounded-xl', className)} aria-hidden="true" />
}

export function EmptyState({
  icon: Icon,
  title,
  description,
  action,
  tone = 'light',
  className,
}: {
  icon: LucideIcon
  title: string
  description?: ReactNode
  action?: ReactNode
  tone?: 'light' | 'dark'
  className?: string
}) {
  return (
    <div
      className={cn(
        'flex flex-col items-center rounded-3xl border border-dashed px-6 py-14 text-center',
        tone === 'light' ? 'border-cream-300 bg-cream-50/60' : 'border-ink-700 bg-ink-800/40',
        className,
      )}
    >
      <span
        className={cn(
          'flex size-14 items-center justify-center rounded-2xl',
          tone === 'light' ? 'bg-ember-50 text-ember-600' : 'bg-ink-700 text-ember-400',
        )}
      >
        <Icon className="size-6" aria-hidden="true" />
      </span>
      <h3 className={cn('mt-4 font-display text-xl font-semibold', tone === 'light' ? 'text-ink-900' : 'text-cream-50')}>
        {title}
      </h3>
      {description && (
        <p className={cn('mt-1.5 max-w-md text-sm leading-relaxed', tone === 'light' ? 'text-ink-500' : 'text-ink-300')}>
          {description}
        </p>
      )}
      {action && <div className="mt-6 flex flex-wrap justify-center gap-2">{action}</div>}
    </div>
  )
}

const ERROR_META: Partial<Record<ApiErrorKind, { icon: LucideIcon; title: string }>> = {
  network: { icon: WifiOff, title: "Can't reach BistroByte" },
  timeout: { icon: Clock3, title: 'The server is taking too long' },
  unavailable: { icon: ServerCrash, title: 'Service temporarily unavailable' },
  server: { icon: ServerCrash, title: 'Something went wrong on our side' },
  forbidden: { icon: ShieldAlert, title: "You don't have access to this" },
  unauthorized: { icon: Lock, title: 'Please sign in again' },
  'session-expired': { icon: Lock, title: 'Your session has expired' },
  'not-found': { icon: SearchX, title: 'Not found' },
}

export function ErrorState({
  error,
  onRetry,
  title,
  tone = 'light',
  className,
  compact = false,
}: {
  error: ApiError
  onRetry?: () => void
  title?: string
  tone?: 'light' | 'dark'
  className?: string
  compact?: boolean
}) {
  const location = useLocation()
  const { user, logout } = useAuth()
  const meta = ERROR_META[error.kind] ?? { icon: CircleAlert, title: 'Something went wrong' }
  const Icon = meta.icon
  const needsSignIn = error.kind === 'unauthorized' || error.kind === 'session-expired' || (error.kind === 'forbidden' && !error.authenticated)
  const dark = tone === 'dark'

  return (
    <div
      role="alert"
      className={cn(
        'flex flex-col items-center rounded-3xl border text-center',
        compact ? 'px-5 py-8' : 'px-6 py-14',
        dark ? 'border-ink-700 bg-ink-800/60' : 'border-chili-100 bg-chili-50/50',
        className,
      )}
    >
      <span
        className={cn(
          'flex size-14 items-center justify-center rounded-2xl',
          dark ? 'bg-ink-700 text-chili-400' : 'bg-chili-50 text-chili-600 ring-1 ring-chili-100',
        )}
      >
        <Icon className="size-6" aria-hidden="true" />
      </span>
      <h3 className={cn('mt-4 font-display text-xl font-semibold', dark ? 'text-cream-50' : 'text-ink-900')}>
        {title ?? meta.title}
      </h3>
      <p className={cn('mt-1.5 max-w-lg text-sm leading-relaxed', dark ? 'text-ink-300' : 'text-ink-600')}>{error.message}</p>
      <div className="mt-6 flex flex-wrap justify-center gap-2">
        {onRetry && error.kind !== 'not-found' && error.kind !== 'forbidden' && (
          <Button variant={dark ? 'subtle-dark' : 'dark'} onClick={onRetry} icon={<RefreshCw className="size-4" aria-hidden="true" />}>
            Try again
          </Button>
        )}
        {needsSignIn && (
          <ButtonLink to="/login" state={{ from: location.pathname }} variant="primary">
            Sign in
          </ButtonLink>
        )}
        {error.kind === 'forbidden' && error.authenticated && user && (
          <Button
            variant={dark ? 'outline-dark' : 'secondary'}
            // The route guard then sends the user to sign-in and back here afterwards.
            onClick={() => logout('switch')}
          >
            Sign in again
          </Button>
        )}
      </div>
    </div>
  )
}

/** Small inline message for form-level and action errors. */
export function InlineAlert({
  tone = 'error',
  title,
  children,
  className,
}: {
  tone?: 'error' | 'warning' | 'info' | 'success'
  title?: string
  children: ReactNode
  className?: string
}) {
  const styles = {
    error: 'border-chili-100 bg-chili-50 text-chili-700',
    warning: 'border-saffron-100 bg-saffron-50 text-saffron-700',
    info: 'border-sky-50 bg-sky-50 text-sky-700',
    success: 'border-basil-100 bg-basil-50 text-basil-700',
  }[tone]
  return (
    <div role={tone === 'error' ? 'alert' : 'status'} className={cn('flex gap-3 rounded-2xl border px-4 py-3 text-sm', styles, className)}>
      <CircleAlert className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
      <div className="min-w-0">
        {title && <p className="font-bold">{title}</p>}
        <div className={cn('break-words', title && 'mt-0.5')}>{children}</div>
      </div>
    </div>
  )
}
