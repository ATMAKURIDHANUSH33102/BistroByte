import { AtSign, CalendarDays, Hash, Info, LogOut, ShieldCheck, Star, UserRound } from 'lucide-react'
import { Link, useNavigate } from 'react-router-dom'
import { loyaltyApi } from '../../api/loyaltyApi'
import { userApi } from '../../api/userApi'
import { PageHeader } from '../../components/ui/Brand'
import { Button } from '../../components/ui/Button'
import { ErrorState, Skeleton } from '../../components/ui/Feedback'
import { useAuth } from '../../context/AuthContext'
import { useApiQuery } from '../../hooks/useApiQuery'
import { useDocumentTitle } from '../../hooks/useDocumentTitle'
import { ROLE_LABELS, formatCurrency, formatDate, formatDateTime } from '../../utils/format'

export default function ProfilePage() {
  useDocumentTitle('Profile')
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const isCustomer = user?.role === 'CUSTOMER'
  const profile = useApiQuery((signal) => userApi.getByUsername(user!.username, signal), [user?.username], { enabled: Boolean(user) })
  const loyaltyBalance = useApiQuery((signal) => loyaltyApi.getBalance(signal), [user?.username], { enabled: isCustomer })
  const loyaltyHistory = useApiQuery((signal) => loyaltyApi.getHistory(signal), [user?.username], { enabled: isCustomer })

  return (
    <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6 lg:py-14">
      <PageHeader eyebrow="Your account" title="Profile" />

      <div className="mt-8">
        {profile.loading ? (
          <Skeleton className="h-72 rounded-3xl" />
        ) : profile.error ? (
          <ErrorState error={profile.error} onRetry={profile.reload} />
        ) : profile.data ? (
          <section className="overflow-hidden rounded-3xl border border-cream-300/80 bg-cream-50 shadow-card">
            <div className="flex items-center gap-4 bg-ink-900 px-6 py-6 text-cream-50">
              <span className="flex size-14 items-center justify-center rounded-full bg-ember-400 font-display text-2xl font-semibold text-ink-950 uppercase" aria-hidden="true">
                {profile.data.username.slice(0, 1)}
              </span>
              <div className="min-w-0">
                <p className="truncate font-display text-2xl font-semibold">{profile.data.username}</p>
                <p className="text-sm text-ink-300">{ROLE_LABELS[profile.data.role]}</p>
              </div>
            </div>
            <dl className="divide-y divide-cream-200 px-6">
              {[
                { icon: UserRound, label: 'Username', value: profile.data.username },
                { icon: AtSign, label: 'Email', value: profile.data.email },
                { icon: ShieldCheck, label: 'Role', value: ROLE_LABELS[profile.data.role] },
                { icon: CalendarDays, label: 'Member since', value: formatDate(profile.data.createdAt) },
                { icon: Hash, label: 'Account ID', value: `#${profile.data.id}` },
              ].map(({ icon: Icon, label, value }) => (
                <div key={label} className="flex items-center gap-4 py-4">
                  <Icon className="size-4.5 shrink-0 text-ink-400" aria-hidden="true" />
                  <dt className="w-32 shrink-0 text-sm text-ink-500">{label}</dt>
                  <dd className="min-w-0 text-sm font-semibold break-words text-ink-900">{value}</dd>
                </div>
              ))}
            </dl>
          </section>
        ) : null}
      </div>

      <p className="mt-6 flex gap-2 text-xs text-ink-500">
        <Info className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
        Profile details are read-only: the BistroByte user service does not offer profile editing or password changes yet.
      </p>

      {isCustomer && (
        <section aria-labelledby="loyalty-history-title" className="mt-8 rounded-3xl border border-cream-300/80 bg-cream-50 p-6 shadow-card">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 id="loyalty-history-title" className="flex items-center gap-2 font-display text-2xl font-semibold text-ink-900">
                <Star className="size-5 fill-saffron-500 text-saffron-600" aria-hidden="true" />
                Bistro
              </h2>
              <p className="mt-1 text-sm text-ink-600">Earn 1 point per ₹10 spent on delivered orders. 100 points = ₹10 off.</p>
            </div>
            {loyaltyBalance.data && (
              <div className="rounded-2xl bg-saffron-50 px-4 py-2.5 text-right ring-1 ring-saffron-200">
                <p className="text-lg font-bold text-ink-900 tabular-nums">{loyaltyBalance.data.points} Points</p>
                <p className="text-xs font-medium text-ink-600 tabular-nums">Value: {formatCurrency(loyaltyBalance.data.pointValue)}</p>
              </div>
            )}
          </div>

          <div className="mt-5 border-t border-cream-200 pt-4">
            <h3 className="text-xs font-bold tracking-wide text-ink-500 uppercase">Points history</h3>
            {loyaltyHistory.loading ? (
              <Skeleton className="mt-3 h-24 rounded-2xl" />
            ) : loyaltyHistory.error ? (
              <ErrorState error={loyaltyHistory.error} onRetry={loyaltyHistory.reload} />
            ) : !loyaltyHistory.data?.length ? (
              <p className="mt-3 text-sm text-ink-500">No Bistro points transactions yet. Complete a delivered order to start earning points.</p>
            ) : (
              <ul className="mt-3 divide-y divide-cream-200">
                {loyaltyHistory.data.map((tx) => (
                  <li key={tx.id} className="flex items-center justify-between gap-4 py-3 text-sm">
                    <div className="min-w-0">
                      <p className="font-semibold text-ink-900">{tx.description}</p>
                      <p className="text-xs text-ink-500">
                        {formatDateTime(tx.createdAt)}
                        {tx.orderId && (
                          <>
                            {' · '}
                            <Link to={`/orders/${tx.orderId}`} className="font-semibold text-ember-600 hover:underline">
                              View order
                            </Link>
                          </>
                        )}
                      </p>
                    </div>
                    <span
                      className={
                        tx.type === 'EARNED'
                          ? 'shrink-0 font-bold text-basil-600 tabular-nums'
                          : 'shrink-0 font-bold text-ember-600 tabular-nums'
                      }
                    >
                      {tx.type === 'EARNED' ? `+${tx.points}` : `-${tx.points}`} pts
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </section>
      )}

      <Button
        variant="secondary"
        className="mt-6"
        onClick={() => {
          logout()
          navigate('/', { replace: true })
        }}
        icon={<LogOut className="size-4" aria-hidden="true" />}
      >
        Sign out
      </Button>
    </div>
  )
}
