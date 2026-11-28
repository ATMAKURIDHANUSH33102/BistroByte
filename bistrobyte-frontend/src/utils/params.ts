import { ApiError } from '../api/errors'

/** Order ids are positive integers assigned by the database; never assume they are sequential. */
export function parseOrderId(value: string | undefined): number | null {
  if (!value || !/^\d+$/.test(value)) return null
  const id = Number(value)
  return Number.isSafeInteger(id) && id > 0 ? id : null
}

export const INVALID_ORDER_LINK = new ApiError({ kind: 'not-found', message: 'That order link is not valid.' })
