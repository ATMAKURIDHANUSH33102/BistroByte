import { Bike, ShoppingBag, UtensilsCrossed, type LucideIcon } from 'lucide-react'
import type { OrderChannel } from '../types/api'

export const CHANNEL_ICONS: Record<OrderChannel, LucideIcon> = {
  DINE_IN: UtensilsCrossed,
  TAKEAWAY: ShoppingBag,
  DELIVERY: Bike,
}
