import { parseBackendDate } from './format'

/** Newest first by creation time, falling back to id for identical timestamps. */
export function sortNewestFirst<T extends { createdAt: string; id: number }>(orders: T[]): T[] {
  return [...orders].sort(
    (a, b) => (parseBackendDate(b.createdAt)?.getTime() ?? 0) - (parseBackendDate(a.createdAt)?.getTime() ?? 0) || b.id - a.id,
  )
}

/** Oldest first — the order a kitchen works through its queue. */
export function sortOldestFirst<T extends { createdAt: string; id: number }>(orders: T[]): T[] {
  return sortNewestFirst(orders).reverse()
}
