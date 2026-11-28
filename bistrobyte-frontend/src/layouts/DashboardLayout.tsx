import { LogOut, Menu, Store, X } from 'lucide-react'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import { navForRole } from '../app/navigation'
import { IconButton } from '../components/ui/Button'
import { Logo } from '../components/ui/Brand'
import { useAuth } from '../context/AuthContext'
import { ROLE_LABELS, cn } from '../utils/format'

/** Operations shell for STAFF and ADMIN: charcoal sidebar, role-specific navigation. */
export default function DashboardLayout() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  // The drawer belongs to the page it was opened on, so navigating closes it.
  const [drawerOpenOn, setDrawerOpenOn] = useState<string | null>(null)
  const drawerOpen = drawerOpenOn === location.pathname
  const setDrawerOpen = (open: boolean) => setDrawerOpenOn(open ? location.pathname : null)
  const drawerRef = useRef<HTMLDialogElement>(null)

  useEffect(() => {
    const dialog = drawerRef.current
    if (!dialog) return
    if (drawerOpen && !dialog.open) dialog.showModal()
    if (!drawerOpen && dialog.open) dialog.close()
  }, [drawerOpen])

  if (!user) return null

  const handleLogout = () => {
    logout()
    navigate('/', { replace: true })
  }

  const sidebar = (
    <SidebarContent
      roleLabel={ROLE_LABELS[user.role]}
      username={user.username}
      onLogout={handleLogout}
      nav={navForRole(user.role).map((item) => (
        <li key={`${item.to}-${item.label}`}>
          <NavLink
            to={item.to}
            end={item.end}
            className={({ isActive }) =>
              cn(
                'flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold transition',
                isActive ? 'bg-ink-700 text-cream-50 shadow-[inset_3px_0_0_var(--color-ember-400)]' : 'text-ink-300 hover:bg-ink-800 hover:text-cream-50',
              )
            }
          >
            <item.icon className="size-4.5 shrink-0" aria-hidden="true" />
            {item.label}
          </NavLink>
        </li>
      ))}
    />
  )

  return (
    <div className="min-h-dvh bg-ink-950 lg:pl-68">
      <a
        href="#main"
        className="sr-only z-[70] rounded-full bg-cream-50 px-4 py-2 text-sm font-semibold text-ink-900 focus:not-sr-only focus:fixed focus:top-3 focus:left-3"
      >
        Skip to content
      </a>

      <aside className="dark-surface fixed inset-y-0 left-0 hidden w-68 flex-col border-r border-ink-800 bg-ink-900 lg:flex">{sidebar}</aside>

      <header className="dark-surface sticky top-0 z-30 flex h-16 items-center justify-between border-b border-ink-800 bg-ink-900/95 px-4 backdrop-blur lg:hidden">
        <Logo tone="dark" to="/" />
        <IconButton tone="dark" label="Open navigation" aria-expanded={drawerOpen} onClick={() => setDrawerOpen(true)}>
          <Menu className="size-5" aria-hidden="true" />
        </IconButton>
      </header>

      <dialog
        ref={drawerRef}
        aria-label="Navigation"
        onCancel={(e) => {
          e.preventDefault()
          setDrawerOpen(false)
        }}
        onClick={(e) => {
          if (e.target === drawerRef.current) setDrawerOpen(false)
        }}
        className="dark-surface m-0 h-dvh max-h-dvh w-[min(20rem,85vw)] max-w-none bg-transparent p-0 backdrop:animate-fade lg:hidden"
      >
        {drawerOpen && (
          <div className="flex h-full animate-fade flex-col bg-ink-900">
            <div className="flex justify-end px-3 pt-3">
              <IconButton tone="dark" label="Close navigation" onClick={() => setDrawerOpen(false)}>
                <X className="size-5" aria-hidden="true" />
              </IconButton>
            </div>
            {sidebar}
          </div>
        )}
      </dialog>

      <main id="main" className="min-w-0">
        <Outlet />
      </main>
    </div>
  )
}

function SidebarContent({
  nav,
  roleLabel,
  username,
  onLogout,
}: {
  nav: ReactNode
  roleLabel: string
  username: string
  onLogout: () => void
}) {
  return (
    <div className="flex min-h-0 flex-1 flex-col px-4 pt-5 pb-4">
      <div className="hidden px-2 lg:block">
        <Logo tone="dark" to="/" />
      </div>
      <p className="mt-6 px-3 text-[11px] font-bold tracking-[0.16em] text-ink-400 uppercase">{roleLabel} workspace</p>
      <nav aria-label="Dashboard" className="mt-3 flex-1 overflow-y-auto">
        <ul className="space-y-1">{nav}</ul>
      </nav>
      <Link
        to="/menu"
        className="mb-3 flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold text-ink-300 transition hover:bg-ink-800 hover:text-cream-50"
      >
        <Store className="size-4.5" aria-hidden="true" />
        View customer menu
      </Link>
      <div className="flex items-center gap-3 rounded-2xl border border-ink-800 bg-ink-800/60 p-3">
        <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-ember-400 font-bold text-ink-950 uppercase" aria-hidden="true">
          {username.slice(0, 1)}
        </span>
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-semibold text-cream-50">{username}</p>
          <p className="truncate text-xs text-ink-400">{roleLabel}</p>
        </div>
        <IconButton tone="dark" label="Sign out" onClick={onLogout}>
          <LogOut className="size-4.5" aria-hidden="true" />
        </IconButton>
      </div>
    </div>
  )
}

/** Page wrapper inside the dashboard: light (cream) or dark (kitchen display) canvas. */
export function DashboardPage({ tone = 'light', children }: { tone?: 'light' | 'dark'; children: ReactNode }) {
  return (
    <div className={cn('min-h-dvh', tone === 'dark' ? 'dark-surface bg-ink-950 text-cream-50' : 'bg-cream-100 text-ink-900')}>
      <div className="mx-auto max-w-7xl animate-fade px-4 py-8 sm:px-6 lg:px-10 lg:py-10">{children}</div>
    </div>
  )
}
