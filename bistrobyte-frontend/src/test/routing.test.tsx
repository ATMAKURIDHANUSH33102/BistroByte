import { act, render, renderHook, screen } from '@testing-library/react'
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { sessionStore } from '../api/session'
import { GuestOnly, RequireRole } from '../components/RouteGuards'
import { AuthProvider } from '../context/AuthContext'
import { ToastProvider } from '../context/ToastContext'
import { usePolling } from '../hooks/usePolling'
import type { Role } from '../types/api'

function signIn(role: Role) {
  sessionStore.set({ token: 'a.b.c', username: `${role.toLowerCase()}-user`, role, expiresAt: Date.now() + 60_000 })
}

function LocationProbe() {
  const location = useLocation()
  return <p data-testid="location">{location.pathname}</p>
}

function renderAt(path: string) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <ToastProvider>
        <AuthProvider>
          <Routes>
            <Route path="/" element={<p>Home page</p>} />
            <Route path="/login" element={<LocationProbe />} />
            <Route path="/home" element={<p>Customer home</p>} />
            <Route element={<GuestOnly />}>
              <Route path="/register" element={<p>Register form</p>} />
            </Route>
            <Route element={<RequireRole roles={['CUSTOMER']} />}>
              <Route path="/orders" element={<p>Customer orders</p>} />
            </Route>
            <Route element={<RequireRole roles={['STAFF', 'ADMIN']} standalone />}>
              <Route path="/kitchen" element={<p>Kitchen board</p>} />
            </Route>
            <Route element={<RequireRole roles={['ADMIN']} standalone />}>
              <Route path="/admin" element={<p>Admin dashboard</p>} />
            </Route>
          </Routes>
        </AuthProvider>
      </ToastProvider>
    </MemoryRouter>,
  )
}

afterEach(() => {
  act(() => sessionStore.clear('logout'))
})

describe('route guards', () => {
  it('sends guests to sign-in', () => {
    renderAt('/orders')
    expect(screen.getByTestId('location')).toHaveTextContent('/login')
  })

  it('lets each role into its own area', () => {
    signIn('STAFF')
    renderAt('/kitchen')
    expect(screen.getByText('Kitchen board')).toBeInTheDocument()
  })

  it('shows access denied for the wrong role instead of the page', () => {
    signIn('CUSTOMER')
    renderAt('/kitchen')
    expect(screen.queryByText('Kitchen board')).not.toBeInTheDocument()
    expect(screen.getByRole('heading', { name: /isn't part of your role/i })).toBeInTheDocument()

    signIn('STAFF')
    renderAt('/admin')
    expect(screen.queryByText('Admin dashboard')).not.toBeInTheDocument()
  })

  it('keeps signed-in users away from registration', () => {
    signIn('CUSTOMER')
    renderAt('/register')
    expect(screen.getByText('Customer home')).toBeInTheDocument()
  })

  it('goes home (not to sign-in) right after a deliberate sign-out', () => {
    signIn('CUSTOMER')
    renderAt('/orders')
    expect(screen.getByText('Customer orders')).toBeInTheDocument()
    act(() => sessionStore.clear('logout'))
    expect(screen.getByText('Home page')).toBeInTheDocument()
  })

  it('asks to sign in again when the session expires', () => {
    signIn('CUSTOMER')
    renderAt('/orders')
    act(() => sessionStore.clear('expired'))
    expect(screen.getByTestId('location')).toHaveTextContent('/login')
  })
})

describe('usePolling', () => {
  it('polls while enabled, refreshes when the tab becomes visible, and stops when disabled', () => {
    vi.useFakeTimers()
    const callback = vi.fn()
    const { rerender, unmount } = renderHook(({ enabled }) => usePolling(callback, 1_000, enabled), {
      initialProps: { enabled: true },
    })

    vi.advanceTimersByTime(3_000)
    expect(callback).toHaveBeenCalledTimes(3)

    document.dispatchEvent(new Event('visibilitychange'))
    expect(callback).toHaveBeenCalledTimes(4)

    rerender({ enabled: false })
    vi.advanceTimersByTime(5_000)
    expect(callback).toHaveBeenCalledTimes(4)

    unmount()
    vi.useRealTimers()
  })
})
