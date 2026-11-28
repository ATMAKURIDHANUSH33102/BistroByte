import { ArrowLeft } from 'lucide-react'
import { Link, Outlet } from 'react-router-dom'
import { Logo, SafeImage } from '../components/ui/Brand'
import { photoUrl } from '../utils/foodImages'

/** Split-screen shell for sign-in and registration. */
export default function AuthLayout() {
  return (
    <div className="grid grid-cols-1 min-h-dvh lg:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)]">
      <div className="flex flex-col px-4 py-6 sm:px-10 lg:px-16">
        <div className="flex items-center justify-between">
          <Logo />
          <Link to="/" className="inline-flex items-center gap-1.5 rounded-full px-3 py-2 text-sm font-semibold text-ink-600 transition hover:bg-cream-200 hover:text-ink-900">
            <ArrowLeft className="size-4" aria-hidden="true" />
            Home
          </Link>
        </div>
        <main id="main" className="flex flex-1 items-center justify-center py-10">
          <div className="w-full max-w-md animate-rise">
            <Outlet />
          </div>
        </main>
      </div>

      <aside className="relative hidden overflow-hidden bg-ink-900 lg:block" aria-hidden="true">
        <SafeImage src={photoUrl('thaliSpices', 1400)} alt="" className="absolute inset-0 size-full opacity-80" loading="eager" />
        <div className="absolute inset-0 bg-linear-to-t from-ink-950/90 via-ink-950/30 to-transparent" />
        <div className="absolute inset-x-0 bottom-0 p-14 text-cream-50">
          <p className="text-xs font-bold tracking-[0.16em] text-ember-300 uppercase">From our kitchen</p>
          <p className="mt-3 max-w-md font-display text-4xl leading-tight font-semibold text-balance">
            One menu. Three ways to enjoy it. Every order followed from pass to plate.
          </p>
        </div>
      </aside>
    </div>
  )
}
