import { Minus, Plus } from 'lucide-react'
import { useId } from 'react'
import { cn } from '../../utils/format'

export interface ChipOption<T extends string> {
  value: T
  label: string
  count?: number
}

/** Single-select chip group (radio semantics). */
export function FilterChips<T extends string>({
  label,
  options,
  value,
  onChange,
  tone = 'light',
}: {
  label: string
  options: ChipOption<T>[]
  value: T
  onChange: (value: T) => void
  tone?: 'light' | 'dark'
}) {
  const name = useId()
  return (
    <fieldset className="min-w-0">
      <legend className="sr-only">{label}</legend>
      <div className="-mx-1 flex gap-2 overflow-x-auto px-1 py-1 [scrollbar-width:none]">
        {options.map((option) => {
          const checked = option.value === value
          return (
            <label
              key={option.value}
              className={cn(
                'relative inline-flex h-9 shrink-0 cursor-pointer items-center gap-1.5 rounded-full px-3.5 text-sm font-semibold transition has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2',
                tone === 'light'
                  ? checked
                    ? 'bg-ink-900 text-cream-50 has-[:focus-visible]:outline-ember-600'
                    : 'border border-cream-300 bg-cream-50 text-ink-700 hover:border-ink-300 has-[:focus-visible]:outline-ember-600'
                  : checked
                    ? 'bg-ember-400 text-ink-950 has-[:focus-visible]:outline-ember-400'
                    : 'border border-ink-700 bg-ink-800 text-ink-200 hover:border-ink-500 has-[:focus-visible]:outline-ember-400',
              )}
            >
              <input
                type="radio"
                name={name}
                value={option.value}
                checked={checked}
                onChange={() => onChange(option.value)}
                className="sr-only"
              />
              {option.label}
              {option.count !== undefined && (
                <span
                  className={cn(
                    'rounded-full px-1.5 text-xs tabular-nums',
                    checked ? (tone === 'light' ? 'bg-ink-700 text-cream-100' : 'bg-ink-950/15') : tone === 'light' ? 'bg-cream-200' : 'bg-ink-700',
                  )}
                >
                  {option.count}
                </span>
              )}
            </label>
          )
        })}
      </div>
    </fieldset>
  )
}

export function QuantityStepper({
  value,
  onChange,
  min = 1,
  max = 99,
  label,
  size = 'md',
}: {
  value: number
  onChange: (value: number) => void
  min?: number
  max?: number
  label: string
  size?: 'sm' | 'md'
}) {
  const button = cn(
    'flex items-center justify-center rounded-full text-ink-700 transition hover:bg-cream-200 hover:text-ink-900 disabled:opacity-30',
    size === 'sm' ? 'size-8' : 'size-9',
  )
  return (
    <div role="group" aria-label={`Quantity for ${label}`} className="inline-flex items-center rounded-full border border-cream-300 bg-cream-50 p-0.5">
      <button type="button" className={button} onClick={() => onChange(value - 1)} disabled={value <= min} aria-label={`Decrease quantity of ${label}`}>
        <Minus className="size-4" aria-hidden="true" />
      </button>
      <span className="min-w-8 text-center text-sm font-bold tabular-nums" aria-live="polite">
        {value}
      </span>
      <button type="button" className={button} onClick={() => onChange(value + 1)} disabled={value >= max} aria-label={`Increase quantity of ${label}`}>
        <Plus className="size-4" aria-hidden="true" />
      </button>
    </div>
  )
}

export function Switch({
  checked,
  onChange,
  label,
  disabled,
  busy,
}: {
  checked: boolean
  onChange: (checked: boolean) => void
  label: string
  disabled?: boolean
  busy?: boolean
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      aria-busy={busy || undefined}
      disabled={disabled || busy}
      onClick={() => onChange(!checked)}
      className={cn(
        'relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition disabled:cursor-wait disabled:opacity-60',
        checked ? 'bg-basil-600' : 'bg-ink-300',
      )}
    >
      <span
        className={cn(
          'inline-block size-5 rounded-full bg-white shadow transition-transform',
          checked ? 'translate-x-5.5' : 'translate-x-0.5',
          busy && 'animate-pulse',
        )}
      />
    </button>
  )
}
