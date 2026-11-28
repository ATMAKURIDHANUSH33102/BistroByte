import { LayoutDashboard, LogOut, Menu, ShoppingBag, Star, UserRound, X } from 'lucide-react'
import { useState } from 'react'
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import { CUSTOMER_NAV, type NavItem } from '../app/navigation'
import { Button, ButtonLink, IconButton } from '../components/ui/Button'
import { Logo } from '../components/ui/Brand'
import { useAuth } from '../context/AuthContext'
import { useLoyalty } from '../context/LoyaltyContext'
import { ROLE_HOME } from '../utils/redirect'
import { useCart } from '../context/CartContext'
import { cn } from '../utils/format'

const CURRENT_YEAR = new Date().getFullYear()

const GUEST_NAV: NavItem[] = [{ to: '/menu', label: 'Menu', icon: ShoppingBag }]

function navLinkClass({ isActive }: { isActive: boolean }) {
  return cn(
    'rounded-full px-3.5 py-2 text-sm font-semibold transition',
    isActive ? 'bg-ink-900 text-cream-50' : 'text-ink-700 hover:bg-cream-200 hover:text-ink-900',
  )
}

/** Customer-facing shell: warm cream, editorial top navigation, full footer. */
export default function SiteLayout() {
  const { user, logout } = useAuth()
  const { balance } = useLoyalty()
  const { itemCount } = useCart()
  const navigate = useNavigate()
  const location = useLocation()
  // The mobile menu belongs to the page it was opened on, so navigating closes it.
  const [menuOpenOn, setMenuOpenOn] = useState<string | null>(null)
  const mobileOpen = menuOpenOn === location.pathname

  const isCustomer = user?.role === 'CUSTOMER'
  const isOperator = user !== null && !isCustomer
  const links = isCustomer ? CUSTOMER_NAV : user ? [] : GUEST_NAV
  const showCart = !isOperator

  const handleLogout = () => {
    logout()
    navigate('/', { replace: true })
  }

  return (
    <div className="flex min-h-dvh flex-col">
      <a
        href="#main"
        className="sr-only z-[70] rounded-full bg-ink-900 px-4 py-2 text-sm font-semibold text-cream-50 focus:not-sr-only focus:fixed focus:top-3 focus:left-3"
      >
        Skip to content
      </a>

      <header className="sticky top-0 z-40 border-b border-cream-300/70 bg-cream-100/85 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-7xl items-center gap-4 px-4 sm:px-6 lg:px-8">
          <Logo to={user ? ROLE_HOME[user.role] : '/'} />

          <nav aria-label="Main" className="ml-6 hidden items-center gap-1 md:flex">
            {links.map((item) => (
              <NavLink key={item.to} to={item.to} end={item.end} className={navLinkClass}>
                {item.label}
              </NavLink>
            ))}
            {!user && (
              <a href="/#how-it-works" className={navLinkClass({ isActive: false })}>
                How it works
              </a>
            )}
          </nav>

          <div className="ml-auto flex items-center gap-1.5">
            {showCart && (
              <Link
                to="/cart"
                className="relative inline-flex size-10 items-center justify-center rounded-full text-ink-700 transition hover:bg-cream-200 hover:text-ink-900"
                aria-label={`Cart, ${itemCount} ${itemCount === 1 ? 'item' : 'items'}`}
              >
                <ShoppingBag className="size-5" aria-hidden="true" />
                {itemCount > 0 && (
                  <span className="absolute -top-0.5 -right-0.5 flex min-w-5 items-center justify-center rounded-full bg-ember-600 px-1 text-[11px] leading-5 font-bold text-white tabular-nums">
                    {itemCount > 99 ? '99+' : itemCount}
                  </span>
                )}
              </Link>
            )}

            <div className="hidden items-center gap-1.5 md:flex">
              {!user && (
                <>
                  <ButtonLink to="/login" variant="ghost" size="sm">
                    Sign in
                  </ButtonLink>
                  <ButtonLink to="/register" variant="primary" size="sm">
                    Create account
                  </ButtonLink>
                </>
              )}
              {isCustomer && (
                <>
                  <Link
                    to="/profile"
                    className="inline-flex items-center gap-1.5 rounded-full bg-saffron-50 px-3 py-1.5 text-xs font-bold text-saffron-700 ring-1 ring-saffron-200 transition hover:bg-saffron-100"
                    title="View your Bistro points and history"
                  >
                    <Star className="size-3.5 fill-saffron-500 text-saffron-600" aria-hidden="true" />
                    <span className="tabular-nums">{balance?.points ?? 0} Points</span>
                  </Link>
                  <NavLink to="/profile" className={({ isActive }) => cn(navLinkClass({ isActive }), 'inline-flex items-center gap-2')}>
                    <UserRound className="size-4" aria-hidden="true" />
                    <span className="max-w-32 truncate">{user.username}</span>
                  </NavLink>
                  <IconButton label="Sign out" onClick={handleLogout}>
                    <LogOut className="size-4.5" aria-hidden="true" />
                  </IconButton>
                </>
              )}
              {isOperator && (
                <>
                  <ButtonLink
                    to={ROLE_HOME[user.role]}
                    variant="dark"
                    size="sm"
                    icon={<LayoutDashboard className="size-4" aria-hidden="true" />}
                  >
                    Open dashboard
                  </ButtonLink>
                  <IconButton label="Sign out" onClick={handleLogout}>
                    <LogOut className="size-4.5" aria-hidden="true" />
                  </IconButton>
                </>
              )}
            </div>

            <IconButton
              label={mobileOpen ? 'Close menu' : 'Open menu'}
              className="md:hidden"
              aria-expanded={mobileOpen}
              aria-controls="mobile-nav"
              onClick={() => setMenuOpenOn(mobileOpen ? null : location.pathname)}
            >
              {mobileOpen ? <X className="size-5" aria-hidden="true" /> : <Menu className="size-5" aria-hidden="true" />}
            </IconButton>
          </div>
        </div>

        {mobileOpen && (
          <nav id="mobile-nav" aria-label="Main" className="animate-fade border-t border-cream-300/70 bg-cream-100 px-4 pt-3 pb-5 md:hidden">
            <ul className="space-y-1">
              {links.map((item) => (
                <li key={item.to}>
                  <NavLink
                    to={item.to}
                    end={item.end}
                    className={({ isActive }) =>
                      cn(
                        'flex items-center gap-3 rounded-2xl px-4 py-3 text-base font-semibold',
                        isActive ? 'bg-ink-900 text-cream-50' : 'text-ink-800 hover:bg-cream-200',
                      )
                    }
                  >
                    <item.icon className="size-5" aria-hidden="true" />
                    {item.label}
                  </NavLink>
                </li>
              ))}
              {isCustomer && (
                <li>
                  <NavLink to="/profile" className="flex items-center justify-between gap-3 rounded-2xl px-4 py-3 text-base font-semibold text-ink-800 hover:bg-cream-200">
                    <span className="flex items-center gap-3">
                      <UserRound className="size-5" aria-hidden="true" />
                      Profile · {user.username}
                    </span>
                    <span className="inline-flex items-center gap-1 rounded-full bg-saffron-50 px-2.5 py-0.5 text-xs font-bold text-saffron-700 ring-1 ring-saffron-200 tabular-nums">
                      <Star className="size-3.5 fill-saffron-500 text-saffron-600" aria-hidden="true" />
                      {balance?.points ?? 0} Points
                    </span>
                  </NavLink>
                </li>
              )}
              {!user && (
                <li>
                  <a href="/#how-it-works" className="flex items-center gap-3 rounded-2xl px-4 py-3 text-base font-semibold text-ink-800 hover:bg-cream-200">
                    How it works
                  </a>
                </li>
              )}
            </ul>
            <div className="mt-4 grid gap-2">
              {!user && (
                <>
                  <ButtonLink to="/login" variant="secondary">
                    Sign in
                  </ButtonLink>
                  <ButtonLink to="/register">Create account</ButtonLink>
                </>
              )}
              {isOperator && (
                <ButtonLink to={ROLE_HOME[user.role]} variant="dark">
                  Open dashboard
                </ButtonLink>
              )}
              {user && (
                <Button variant="secondary" onClick={handleLogout} icon={<LogOut className="size-4" aria-hidden="true" />}>
                  Sign out
                </Button>
              )}
            </div>
          </nav>
        )}
      </header>

      <main id="main" className="flex-1">
        <Outlet />
      </main>

      <SiteFooter />
    </div>
  )
}

function SiteFooter() {
  return (
    <footer className="bg-ink-900 text-ink-300">
      <div className="mx-auto grid grid-cols-1 max-w-7xl gap-10 px-4 py-14 sm:px-6 md:grid-cols-[1.4fr_1fr_1fr] lg:px-8">
        <div>
          <Logo tone="dark" />
          <p className="mt-4 max-w-sm text-sm leading-relaxed">
            Multi-channel restaurant ordering and kitchen execution — dine-in, takeaway and delivery from one menu.
          </p>
          <p className="mt-4 text-xs text-ink-400">PS002 · Multi-Channel Restaurant Management &amp; Kitchen Execution System</p>
        </div>
        <nav aria-label="Footer" className="text-sm">
          <p className="font-semibold text-cream-100">Explore</p>
          <ul className="mt-3 space-y-2">
            <li>
              <Link className="hover:text-cream-50" to="/menu">
                Menu
              </Link>
            </li>
            <li>
              <a className="hover:text-cream-50" href="/#how-it-works">
                How it works
              </a>
            </li>
            <li>
              <Link className="hover:text-cream-50" to="/track">
                Track an order
              </Link>
            </li>
          </ul>
        </nav>
        <nav aria-label="Account" className="text-sm">
          <p className="font-semibold text-cream-100">Account</p>
          <ul className="mt-3 space-y-2">
            <li>
              <Link className="hover:text-cream-50" to="/login">
                Sign in
              </Link>
            </li>
            <li>
              <Link className="hover:text-cream-50" to="/register">
                Create an account
              </Link>
            </li>
            <li>
              <Link className="hover:text-cream-50" to="/orders">
                My orders
              </Link>
            </li>
          </ul>
        </nav>
      </div>
      <div className="border-t border-ink-800">
        <div className="mx-auto flex max-w-7xl flex-col gap-2 px-4 py-5 text-xs text-ink-400 sm:flex-row sm:justify-between sm:px-6 lg:px-8">
          <p>© {CURRENT_YEAR} BistroByte · Built on Spring Boot microservices behind an API gateway.</p>
          <p>Food photography from Unsplash is illustrative.</p>
        </div>
      </div>
    </footer>
  )
}
