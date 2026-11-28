import { Ban, Check, Clock3 } from 'lucide-react'
import type { OrderTracking } from '../types/api'
import { cn } from '../utils/format'
import { CHANNEL_WORKFLOW, isTerminalStatus, statusLabel, workflowIndex } from '../utils/orderWorkflow'
import { parseTimelineEntry } from '../utils/timeline'

/** Stage-by-stage progress for the order's channel, driven by the backend's currentStatus. */
export function ProgressStepper({ tracking }: { tracking: OrderTracking }) {
  const steps = CHANNEL_WORKFLOW[tracking.channel]
  const cancelled = tracking.currentStatus === 'CANCELLED'
  const current = workflowIndex(tracking.channel, tracking.currentStatus)

  return (
    <div>
      {cancelled && (
        <div className="mb-6 flex items-center gap-3 rounded-2xl bg-chili-50 px-4 py-3 text-sm font-semibold text-chili-700 ring-1 ring-chili-100">
          <Ban className="size-5 shrink-0" aria-hidden="true" />
          This order was cancelled.
        </div>
      )}
      <ol className="grid grid-cols-1 gap-0 md:grid-cols-5" aria-label="Order progress">
        {steps.map((step, index) => {
          const done = !cancelled && current >= 0 && index < current
          const active = !cancelled && index === current
          const finished = active && isTerminalStatus(step)
          const state = done || finished ? 'complete' : active ? 'current' : 'upcoming'
          return (
            <li key={step} className="relative flex gap-4 pb-6 md:flex-col md:items-center md:gap-3 md:pb-0 md:text-center">
              {/* connector */}
              {index < steps.length - 1 && (
                <span
                  aria-hidden="true"
                  className={cn(
                    'absolute top-9 left-[17px] h-[calc(100%-2.25rem)] w-0.5 md:top-[17px] md:left-[calc(50%+22px)] md:h-0.5 md:w-[calc(100%-44px)]',
                    done ? 'bg-ember-500' : 'bg-cream-300',
                  )}
                />
              )}
              <span
                className={cn(
                  'relative z-10 flex size-9 shrink-0 items-center justify-center rounded-full text-sm font-bold ring-4 ring-cream-50 transition',
                  state === 'complete' && 'bg-ember-600 text-white',
                  state === 'current' && 'bg-ink-900 text-cream-50',
                  state === 'upcoming' && 'bg-cream-200 text-ink-400',
                )}
              >
                {state === 'complete' ? <Check className="size-4.5" aria-hidden="true" /> : index + 1}
                {state === 'current' && <span className="absolute inset-0 animate-ping rounded-full bg-ink-900/25" aria-hidden="true" />}
              </span>
              <div className="pt-1.5 md:pt-0">
                <p className={cn('text-sm font-bold', state === 'upcoming' ? 'text-ink-400' : 'text-ink-900')}>
                  {statusLabel(step, tracking.channel)}
                </p>
                <p className="text-xs text-ink-500">
                  {state === 'complete' ? 'Done' : state === 'current' ? 'Current stage' : 'Up next'}
                  <span className="sr-only">{state === 'current' ? ' (current)' : ''}</span>
                </p>
              </div>
            </li>
          )
        })}
      </ol>
      {!cancelled && current === -1 && (
        <p className="mt-4 text-sm text-ink-600">
          Current status reported by the kitchen: <strong>{statusLabel(tracking.currentStatus, tracking.channel)}</strong>
        </p>
      )}
    </div>
  )
}

/** The backend's own progress log, shown verbatim with light formatting. */
export function KitchenLog({ entries }: { entries: string[] }) {
  if (entries.length === 0) return <p className="text-sm text-ink-500">No progress updates yet.</p>
  return (
    <ol className="space-y-4">
      {entries.map((raw, index) => {
        const entry = parseTimelineEntry(raw)
        const latest = index === entries.length - 1
        return (
          <li key={`${index}-${raw}`} className="flex gap-3">
            <span
              className={cn('mt-1.5 size-2.5 shrink-0 rounded-full', latest ? 'bg-ember-500 ring-4 ring-ember-100' : 'bg-ink-300')}
              aria-hidden="true"
            />
            <div className="min-w-0">
              <p className="flex flex-wrap items-center gap-x-2 text-xs font-bold tracking-wide text-ink-500 uppercase">
                {entry.stage && <span>{entry.stage.replace(/_/g, ' ')}</span>}
                {entry.time && (
                  <span className="inline-flex items-center gap-1 font-semibold normal-case">
                    <Clock3 className="size-3" aria-hidden="true" />
                    {entry.time}
                  </span>
                )}
              </p>
              <p className={cn('mt-0.5 text-sm break-words', latest ? 'font-semibold text-ink-900' : 'text-ink-600')}>{entry.text}</p>
            </div>
          </li>
        )
      })}
    </ol>
  )
}
