import axios from 'axios'
import { config } from '../app/config'
import { ApiError, toApiError } from './errors'
import { isSessionExpired, sessionStore } from './session'

declare module 'axios' {
  interface AxiosRequestConfig {
    /** Do not attach the bearer token (login / register). */
    skipAuth?: boolean
  }
}

/** Single Axios instance for every call to the API Gateway. */
export const http = axios.create({
  baseURL: config.apiBaseUrl,
  timeout: config.timeoutMs,
  headers: { Accept: 'application/json' },
})

http.interceptors.request.use((request) => {
  if (request.data !== undefined && !request.headers.has('Content-Type')) {
    request.headers.set('Content-Type', 'application/json')
  }
  if (request.skipAuth) return request

  const session = sessionStore.get()
  if (session) {
    if (isSessionExpired(session)) {
      sessionStore.clear('expired')
      throw new ApiError({
        kind: 'session-expired',
        status: 401,
        message: 'Your session has expired. Please sign in again.',
      })
    }
    request.headers.set('Authorization', `Bearer ${session.token}`)
  }
  return request
})

http.interceptors.response.use(
  (response) => response,
  (error: unknown) => {
    const apiError = toApiError(error)
    // A 401 on an authenticated call means the backend no longer accepts this token.
    if (apiError.kind === 'unauthorized' && apiError.authenticated) {
      sessionStore.clear('expired')
    }
    return Promise.reject(apiError)
  },
)
