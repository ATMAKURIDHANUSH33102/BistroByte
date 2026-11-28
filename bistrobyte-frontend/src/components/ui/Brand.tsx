import { UtensilsCrossed } from 'lucide-react'
import { useState, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import type { Category } from '../../types/api'
import { cn } from '../../utils/format'
import { dishImageUrl } from '../../utils/foodImages'

export function Logo({ tone = 'light', to = '/', className }: { tone?: 'light' | 'dark'; to?: string; className?: string }) {
  return (
    <Link to={to} className={cn('group inline-flex items-center gap-2.5', className)} aria-label="BistroByte home">
      <span
        className={cn(
          'flex size-9 items-center justify-center rounded-xl transition group-hover:rotate-[-6deg]',
          tone === 'light' ? 'bg-ink-900' : 'bg-cream-50',
        )}
        aria-hidden="true"
      >
        <svg viewBox="0 0 32 32" className="size-7">
          <path d="M9 22.5h14" stroke="#e8743b" strokeWidth="2.4" strokeLinecap="round" />
          <path
            d="M10.5 20a5.5 5.5 0 0 1 11 0"
            fill="none"
            stroke={tone === 'light' ? '#fbf7f0' : '#1c1a17'}
            strokeWidth="2.4"
            strokeLinecap="round"
          />
          <circle cx="16" cy="12" r="1.6" fill="#e8743b" />
        </svg>
      </span>
      <span className={cn('font-display text-xl font-semibold tracking-tight', tone === 'light' ? 'text-ink-900' : 'text-cream-50')}>
        Bistro<span className={tone === 'light' ? 'text-ember-600' : 'text-ember-400'}>Byte</span>
      </span>
    </Link>
  )
}

/** Image with a graceful branded fallback if the photo fails to load. */
export function SafeImage({
  src,
  alt,
  className,
  fallbackLabel,
  loading = 'lazy',
}: {
  src: string
  alt: string
  className?: string
  fallbackLabel?: ReactNode
  loading?: 'lazy' | 'eager'
}) {
  const [failed, setFailed] = useState(false)
  if (failed) {
    return (
      <div
        role="img"
        aria-label={alt}
        className={cn('flex flex-col items-center justify-center gap-2 bg-linear-to-br from-cream-200 to-ember-100 text-ember-700', className)}
      >
        <UtensilsCrossed className="size-8 opacity-70" aria-hidden="true" />
        {fallbackLabel && <span className="px-4 text-center font-display text-sm font-semibold">{fallbackLabel}</span>}
      </div>
    )
  }
  return <img src={src} alt={alt} loading={loading} decoding="async" onError={() => setFailed(true)} className={cn('object-cover', className)} />
}

export function DishImage({
  name,
  category,
  className,
  width,
  height,
  loading,
}: {
  name: string
  category: Category
  className?: string
  width?: number
  height?: number
  loading?: 'lazy' | 'eager'
}) {
  return (
    <SafeImage
      src={dishImageUrl(name, category, width, height)}
      alt={`Illustrative photo for ${name}`}
      className={className}
      fallbackLabel={name}
      loading={loading}
    />
  )
}

export function PageHeader({
  eyebrow,
  title,
  description,
  actions,
  tone = 'light',
}: {
  eyebrow?: string
  title: string
  description?: ReactNode
  actions?: ReactNode
  tone?: 'light' | 'dark'
}) {
  return (
    <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div className="min-w-0">
        {eyebrow && <p className={cn('eyebrow', tone === 'dark' && 'text-ember-400')}>{eyebrow}</p>}
        <h1
          className={cn(
            'mt-1 font-display text-3xl font-semibold tracking-tight text-balance sm:text-4xl',
            tone === 'light' ? 'text-ink-900' : 'text-cream-50',
          )}
        >
          {title}
        </h1>
        {description && (
          <p className={cn('mt-2 max-w-2xl text-sm leading-relaxed sm:text-base', tone === 'light' ? 'text-ink-500' : 'text-ink-300')}>
            {description}
          </p>
        )}
      </div>
      {actions && <div className="flex shrink-0 flex-wrap items-center gap-2">{actions}</div>}
    </div>
  )
}
