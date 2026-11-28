import {
  Ban,
  Bike,
  CheckCheck,
  ChefHat,
  CircleCheck,
  CircleDot,
  PackageCheck,
  type LucideIcon,
} from 'lucide-react'
import type { ReactNode } from 'react'
import type { ChefType, OrderChannel, OrderStatus } from '../../types/api'
import { CHANNEL_ICONS } from '../../utils/channelIcons'
import { CHANNEL_LABELS, cn, formatChefType } from '../../utils/format'
import { statusLabel } from '../../utils/orderWorkflow'

export type BadgeTone = 'neutral' | 'ember' | 'success' | 'warning' | 'danger' | 'info' | 'dark'

const TONES: Record<BadgeTone, string> = {
  neutral: 'bg-cream-200 text-ink-700 ring-cream-300',
  ember: 'bg-ember-50 text-ember-700 ring-ember-100',
  success: 'bg-basil-50 text-basil-700 ring-basil-100',
  warning: 'bg-saffron-50 text-saffron-700 ring-saffron-100',
  danger: 'bg-chili-50 text-chili-700 ring-chili-100',
  info: 'bg-sky-50 text-sky-700 ring-sky-50',
  dark: 'bg-ink-800 text-cream-100 ring-ink-700',
}

export function Badge({
  tone = 'neutral',
  icon,
  children,
  className,
}: {
  tone?: BadgeTone
  icon?: ReactNode
  children: ReactNode
  className?: string
}) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold whitespace-nowrap ring-1 ring-inset',
        TONES[tone],
        className,
      )}
    >
      {icon}
      {children}
    </span>
  )
}

const STATUS_META: Record<OrderStatus, { tone: BadgeTone; icon: LucideIcon }> = {
  PLACED: { tone: 'info', icon: CircleDot },
  CONFIRMED: { tone: 'ember', icon: CircleCheck },
  PREPARING: { tone: 'warning', icon: ChefHat },
  READY_FOR_PICKUP: { tone: 'success', icon: PackageCheck },
  OUT_FOR_DELIVERY: { tone: 'success', icon: Bike },
  DELIVERED: { tone: 'neutral', icon: CheckCheck },
  CANCELLED: { tone: 'danger', icon: Ban },
}

/** Status is always shown as icon + text, never colour alone. */
export function StatusBadge({ status, channel, className }: { status: OrderStatus; channel?: OrderChannel; className?: string }) {
  const meta = STATUS_META[status]
  const Icon = meta.icon
  return (
    <Badge tone={meta.tone} icon={<Icon className="size-3.5" aria-hidden="true" />} className={className}>
      {statusLabel(status, channel)}
    </Badge>
  )
}

export function ChannelBadge({ channel, tone = 'neutral' }: { channel: OrderChannel; tone?: BadgeTone }) {
  const Icon = CHANNEL_ICONS[channel]
  return (
    <Badge tone={tone} icon={<Icon className="size-3.5" aria-hidden="true" />}>
      {CHANNEL_LABELS[channel]}
    </Badge>
  )
}

export function ChefBadge({ chefType, tone = 'neutral' }: { chefType?: ChefType | null; tone?: BadgeTone }) {
  return (
    <Badge tone={tone} icon={<ChefHat className="size-3.5" aria-hidden="true" />}>
      {formatChefType(chefType)}
    </Badge>
  )
}

export function AvailabilityBadge({ available }: { available: boolean }) {
  return available ? (
    <Badge tone="success" icon={<span className="size-1.5 rounded-full bg-basil-600" aria-hidden="true" />}>
      Available
    </Badge>
  ) : (
    <Badge tone="danger" icon={<Ban className="size-3.5" aria-hidden="true" />}>
      Sold out
    </Badge>
  )
}
