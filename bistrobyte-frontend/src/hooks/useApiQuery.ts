import { useCallback, useEffect, useRef, useState, type DependencyList } from 'react'
import { type ApiError, toApiError } from '../api/errors'

export interface ApiQueryState<T> {
  data: T | undefined
  error: ApiError | undefined
  /** True only while there is no data yet (first load) — show skeletons. */
  loading: boolean
  /** True while re-fetching with data already on screen — keep the frame, dim it. */
  refreshing: boolean
  /** When the last successful response arrived. */
  updatedAt: Date | null
}

export interface ApiQuery<T> extends ApiQueryState<T> {
  reload: () => void
  /** Replace data with a backend-confirmed value (e.g. the response of a PATCH). */
  setData: (updater: (current: T | undefined) => T | undefined) => void
}

/**
 * Fetches data with cancellation on unmount / dependency change. Errors are
 * normalised to ApiError. Re-fetches keep the previous data on screen.
 */
export function useApiQuery<T>(
  fetcher: (signal: AbortSignal) => Promise<T>,
  deps: DependencyList,
  options: { enabled?: boolean } = {},
): ApiQuery<T> {
  const enabled = options.enabled ?? true
  const fetcherRef = useRef(fetcher)
  // Keep the latest fetcher without re-running the request effect (runs before it).
  useEffect(() => {
    fetcherRef.current = fetcher
  })

  const [nonce, setNonce] = useState(0)
  const [state, setState] = useState<ApiQueryState<T>>({
    data: undefined,
    error: undefined,
    loading: enabled,
    refreshing: false,
    updatedAt: null,
  })

  useEffect(() => {
    if (!enabled) {
      setState((s) => ({ ...s, loading: false, refreshing: false }))
      return
    }
    const controller = new AbortController()
    setState((s) => ({ ...s, loading: s.data === undefined, refreshing: s.data !== undefined }))

    fetcherRef
      .current(controller.signal)
      .then((data) => {
        if (controller.signal.aborted) return
        setState({ data, error: undefined, loading: false, refreshing: false, updatedAt: new Date() })
      })
      .catch((err: unknown) => {
        if (controller.signal.aborted) return
        const apiError = toApiError(err)
        if (apiError.kind === 'cancelled') return
        setState((s) => ({ ...s, error: apiError, loading: false, refreshing: false }))
      })

    return () => controller.abort()
    // eslint-disable-next-line react-hooks/exhaustive-deps -- deps are supplied by the caller
  }, [...deps, nonce, enabled])

  const reload = useCallback(() => setNonce((n) => n + 1), [])
  const setData = useCallback((updater: (current: T | undefined) => T | undefined) => {
    setState((s) => ({ ...s, data: updater(s.data) }))
  }, [])

  return { ...state, reload, setData }
}
