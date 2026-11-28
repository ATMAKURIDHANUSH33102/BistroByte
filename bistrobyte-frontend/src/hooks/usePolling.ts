import { useEffect, useRef } from 'react'

/**
 * Calls `callback` every `intervalMs` while `enabled` and the tab is visible, and
 * once more as soon as a hidden tab becomes visible again. Stops on unmount, when
 * disabled, or when intervalMs is 0. This is periodic polling of REST endpoints —
 * the backend does not push real-time events.
 */
export function usePolling(callback: () => void, intervalMs: number, enabled: boolean) {
  const callbackRef = useRef(callback)
  useEffect(() => {
    callbackRef.current = callback
  })

  useEffect(() => {
    if (!enabled || intervalMs <= 0) return
    const id = window.setInterval(() => {
      if (document.visibilityState === 'visible') callbackRef.current()
    }, intervalMs)
    const onVisibilityChange = () => {
      if (document.visibilityState === 'visible') callbackRef.current()
    }
    document.addEventListener('visibilitychange', onVisibilityChange)
    return () => {
      window.clearInterval(id)
      document.removeEventListener('visibilitychange', onVisibilityChange)
    }
  }, [enabled, intervalMs])
}
