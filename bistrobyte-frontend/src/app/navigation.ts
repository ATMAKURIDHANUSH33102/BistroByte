import {
  BookOpenText,
  ChefHat,
  ClipboardList,
  Home,
  LayoutDashboard,
  MapPinned,
  ToggleRight,
  Users,
  UtensilsCrossed,
  type LucideIcon,
} from 'lucide-react'
import type { Role } from '../types/api'

export interface NavItem {
  to: string
  label: string
  icon: LucideIcon
  /** Match the path exactly (for index-like routes). */
  end?: boolean
}

export const CUSTOMER_NAV: NavItem[] = [
  { to: '/home', label: 'Home', icon: Home, end: true },
  { to: '/menu', label: 'Menu', icon: BookOpenText },
  { to: '/orders', label: 'My orders', icon: ClipboardList },
  { to: '/track', label: 'Track order', icon: MapPinned },
]

export const STAFF_NAV: NavItem[] = [
  { to: '/kitchen', label: 'Kitchen board', icon: ChefHat, end: true },
  { to: '/kitchen/orders', label: 'Orders', icon: ClipboardList },
  { to: '/kitchen/availability', label: 'Menu availability', icon: ToggleRight },
]

export const ADMIN_NAV: NavItem[] = [
  { to: '/admin', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/admin/menu', label: 'Menu management', icon: UtensilsCrossed },
  { to: '/kitchen/orders', label: 'Orders', icon: ClipboardList },
  { to: '/kitchen', label: 'Kitchen board', icon: ChefHat, end: true },
  { to: '/admin/users', label: 'Users', icon: Users },
]

/** Navigation shown to each role. The backend still authorises every request. */
export function navForRole(role: Role): NavItem[] {
  switch (role) {
    case 'CUSTOMER':
      return CUSTOMER_NAV
    case 'STAFF':
      return STAFF_NAV
    case 'ADMIN':
      return ADMIN_NAV
  }
}
