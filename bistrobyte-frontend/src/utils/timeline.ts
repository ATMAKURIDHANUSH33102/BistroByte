export interface TimelineEntry {
  /** Stage tag written by the backend, e.g. "PLACED", "CONFIRMED", "COMPLETED". */
  stage: string
  /** Clock time when the backend includes one (only the PLACED entry has it). */
  time: string | null
  text: string
}

const ENTRY_PATTERN = /^\[([A-Z_]+)(?:\s+at\s+([^\]]+))?\]\s*(.*)$/

/**
 * Parses one `progressTimeline` string from GET /api/orders/{id}/track, e.g.
 * "[PLACED at 23:15:59] Order successfully received by BistroByte".
 * Unrecognised strings are kept verbatim.
 */
export function parseTimelineEntry(raw: string): TimelineEntry {
  const match = ENTRY_PATTERN.exec(raw.trim())
  if (!match) return { stage: '', time: null, text: raw }
  return { stage: match[1] ?? '', time: match[2] ?? null, text: match[3] ?? '' }
}
