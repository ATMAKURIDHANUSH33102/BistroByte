import { Loader2 } from 'lucide-react'
import { lazy, Suspense, useEffect } from 'react'
import { BrowserRouter, Route, Routes, useLocation } from 'react-router-dom'
import { ErrorBoundary } from '../components/ErrorBoundary'
import { GuestOnly, RequireRole } from '../components/RouteGuards'
import { AuthProvider } from '../context/AuthContext'
import { CartProvider } from '../context/CartContext'
import { LoyaltyProvider } from '../context/LoyaltyContext'
import { ToastProvider } from '../context/ToastContext'
import AuthLayout from '../layouts/AuthLayout'
import DashboardLayout from '../layouts/DashboardLayout'
import SiteLayout from '../layouts/SiteLayout'
import NotFoundPage from '../pages/NotFoundPage'

const LandingPage = lazy(() => import('../pages/public/LandingPage'))
const MenuPage = lazy(() => import('../pages/public/MenuPage'))
const LoginPage = lazy(() => import('../pages/auth/LoginPage'))
const RegisterPage = lazy(() => import('../pages/auth/RegisterPage'))
const CustomerHomePage = lazy(() => import('../pages/customer/CustomerHomePage'))
const CartPage = lazy(() => import('../pages/customer/CartPage'))
const CheckoutPage = lazy(() => import('../pages/customer/CheckoutPage'))
const OrderConfirmationPage = lazy(() => import('../pages/customer/OrderConfirmationPage'))
const OrdersPage = lazy(() => import('../pages/customer/OrdersPage'))
const OrderDetailPage = lazy(() => import('../pages/customer/OrderDetailPage'))
const TrackLookupPage = lazy(() => import('../pages/customer/TrackLookupPage'))
const TrackOrderPage = lazy(() => import('../pages/customer/TrackOrderPage'))
const ProfilePage = lazy(() => import('../pages/customer/ProfilePage'))
const KitchenBoardPage = lazy(() => import('../pages/staff/KitchenBoardPage'))
const StaffOrdersPage = lazy(() => import('../pages/staff/StaffOrdersPage'))
const AvailabilityPage = lazy(() => import('../pages/staff/AvailabilityPage'))
const AdminDashboardPage = lazy(() => import('../pages/admin/AdminDashboardPage'))
const MenuManagementPage = lazy(() => import('../pages/admin/MenuManagementPage'))
const UsersPage = lazy(() => import('../pages/admin/UsersPage'))

function PageFallback() {
  return (
    <div className="flex min-h-[50dvh] items-center justify-center" role="status">
      <Loader2 className="size-6 animate-spin text-ember-600" aria-hidden="true" />
      <span className="sr-only">Loading…</span>
    </div>
  )
}

function ScrollToTop() {
  const { pathname } = useLocation()
  useEffect(() => {
    window.scrollTo({ top: 0 })
  }, [pathname])
  return null
}

function AppRoutes() {
  const { pathname } = useLocation()
  return (
    <ErrorBoundary resetKey={pathname}>
      <Suspense fallback={<PageFallback />}>
        <Routes>
          {/* Guest + customer experience */}
          <Route element={<SiteLayout />}>
            <Route index element={<LandingPage />} />
            <Route path="menu" element={<MenuPage />} />
            <Route path="cart" element={<CartPage />} />
            <Route element={<RequireRole roles={['CUSTOMER']} />}>
              <Route path="home" element={<CustomerHomePage />} />
              <Route path="checkout" element={<CheckoutPage />} />
              <Route path="orders" element={<OrdersPage />} />
              <Route path="orders/:orderId" element={<OrderDetailPage />} />
              <Route path="orders/:orderId/confirmation" element={<OrderConfirmationPage />} />
              <Route path="track" element={<TrackLookupPage />} />
              <Route path="track/:orderId" element={<TrackOrderPage />} />
              <Route path="profile" element={<ProfilePage />} />
            </Route>
            <Route path="*" element={<NotFoundPage />} />
          </Route>

          {/* Authentication */}
          <Route element={<GuestOnly />}>
            <Route element={<AuthLayout />}>
              <Route path="login" element={<LoginPage />} />
              <Route path="register" element={<RegisterPage />} />
            </Route>
          </Route>

          {/* Kitchen operations (staff and admin) */}
          <Route element={<RequireRole roles={['STAFF', 'ADMIN']} standalone />}>
            <Route element={<DashboardLayout />}>
              <Route path="kitchen" element={<KitchenBoardPage />} />
              <Route path="kitchen/orders" element={<StaffOrdersPage />} />
              <Route path="kitchen/availability" element={<AvailabilityPage />} />
            </Route>
          </Route>

          {/* Administration */}
          <Route element={<RequireRole roles={['ADMIN']} standalone />}>
            <Route element={<DashboardLayout />}>
              <Route path="admin" element={<AdminDashboardPage />} />
              <Route path="admin/menu" element={<MenuManagementPage />} />
              <Route path="admin/users" element={<UsersPage />} />
            </Route>
          </Route>
        </Routes>
      </Suspense>
    </ErrorBoundary>
  )
}

export default function App() {
  return (
    <BrowserRouter>
      <ToastProvider>
        <AuthProvider>
          <LoyaltyProvider>
            <CartProvider>
              <ScrollToTop />
              <AppRoutes />
            </CartProvider>
          </LoyaltyProvider>
        </AuthProvider>
      </ToastProvider>
    </BrowserRouter>
  )
}
