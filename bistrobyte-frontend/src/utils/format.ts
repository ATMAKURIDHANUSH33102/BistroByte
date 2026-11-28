import { config } from '../app/config'
import type { Category, ChefType, OrderChannel, Role } from '../types/api'

const currencyFormatter = new Intl.NumberFormat(config.locale, {
  style: 'currency',
  currency: config.currency,
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
})

const compactCurrencyFormatter = new Intl.NumberFormat(config.locale, {
  style: 'currency',
  currency: config.currency,
  notation: 'compact',
  maximumFractionDigits: 1,
})

export function formatCurrency(amount: number | null | undefined): string {
  return typeof amount === 'number' && Number.isFinite(amount) ? currencyFormatter.format(amount) : '—'
}

export function formatCompactCurrency(amount: number): string {
  return amount >= 100_000 ? compactCurrencyFormatter.format(amount) : currencyFormatter.format(amount)
}

/**
 * The backend serialises java.time.LocalDateTime without a zone and with up to
 * nine fractional digits ("2026-10-13T23:15:59.520599"). Interpret it as local
 * time and trim the fraction to milliseconds so every browser parses it.
 */
export function parseBackendDate(value: string | null | undefined): Date | null {
  if (!value) return null
  const normalised = value.replace(/(\.\d{3})\d+/, '$1')
  const date = new Date(normalised)
  return Number.isNaN(date.getTime()) ? null : date
}

const dateTimeFormatter = new Intl.DateTimeFormat(config.locale, {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
  hour: 'numeric',
  minute: '2-digit',
})
const timeFormatter = new Intl.DateTimeFormat(config.locale, { hour: 'numeric', minute: '2-digit' })
const dateFormatter = new Intl.DateTimeFormat(config.locale, { day: 'numeric', month: 'short', year: 'numeric' })

export function formatDateTime(value: string | null | undefined): string {
  const date = parseBackendDate(value)
  return date ? dateTimeFormatter.format(date) : '—'
}

export function formatTime(value: string | Date | null | undefined): string {
  const date = value instanceof Date ? value : parseBackendDate(value)
  return date ? timeFormatter.format(date) : '—'
}

export function formatDate(value: string | null | undefined): string {
  const date = parseBackendDate(value)
  return date ? dateFormatter.format(date) : '—'
}

/** "just now", "12 min ago", "3 h ago", or a date for older values. */
export function formatRelative(value: string | null | undefined, now = Date.now()): string {
  const date = parseBackendDate(value)
  if (!date) return '—'
  const minutes = Math.round((now - date.getTime()) / 60_000)
  if (minutes < 1) return 'just now'
  if (minutes < 60) return `${minutes} min ago`
  const hours = Math.floor(minutes / 60)
  if (hours < 24) return `${hours} h ago`
  return dateFormatter.format(date)
}

export function minutesSince(value: string | null | undefined, now = Date.now()): number | null {
  const date = parseBackendDate(value)
  return date ? Math.max(0, Math.floor((now - date.getTime()) / 60_000)) : null
}

export const CATEGORY_LABELS: Record<Category, string> = {
  STARTER: 'Starters',
  MAIN_COURSE: 'Main course',
  BEVERAGE: 'Beverages',
  DESSERT: 'Desserts',
  SIDE: 'Sides',
}

export const CHANNEL_LABELS: Record<OrderChannel, string> = {
  DINE_IN: 'Dine-in',
  TAKEAWAY: 'Takeaway',
  DELIVERY: 'Delivery',
}

export const CHEF_LABELS: Record<ChefType, string> = {
  ANY: 'Any Chef',
  INDIAN: 'Indian Chef',
  CHINESE: 'Chinese Chef',
  CONTINENTAL: 'Continental Chef',
  ITALIAN: 'Italian Chef',
  PASTRY: 'Pastry Chef',
}

export function formatChefType(chefType?: ChefType | null): string {
  return (chefType && CHEF_LABELS[chefType]) || CHEF_LABELS.ANY
}

export const ROLE_LABELS: Record<Role, string> = {
  CUSTOMER: 'Customer',
  STAFF: 'Kitchen staff',
  ADMIN: 'Administrator',
}

export function pluralize(count: number, singular: string, plural = `${singular}s`): string {
  return `${count} ${count === 1 ? singular : plural}`
}

export function cn(...classes: Array<string | false | null | undefined>): string {
  return classes.filter(Boolean).join(' ')
}
