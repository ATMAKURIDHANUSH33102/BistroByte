import { ArrowLeft, Soup } from 'lucide-react'
import { ButtonLink } from '../components/ui/Button'
import { useAuth } from '../context/AuthContext'
import { ROLE_HOME } from '../utils/redirect'
import { useDocumentTitle } from '../hooks/useDocumentTitle'

export default function NotFoundPage() {
  useDocumentTitle('Page not found')
  const { user } = useAuth()
  return (
    <div className="flex min-h-[70dvh] items-center justify-center bg-cream-100 px-4 py-16">
      <div className="w-full max-w-lg animate-rise text-center">
        <span className="mx-auto flex size-16 items-center justify-center rounded-2xl bg-ember-50 text-ember-600 ring-1 ring-ember-100">
          <Soup className="size-7" aria-hidden="true" />
        </span>
        <p className="eyebrow mt-6">404</p>
        <h1 className="mt-2 font-display text-4xl font-semibold tracking-tight text-ink-900">This page isn't on the menu</h1>
        <p className="mt-3 text-ink-500">The link may be broken, or the page may have moved.</p>
        <div className="mt-8 flex flex-wrap justify-center gap-2">
          <ButtonLink to={user ? ROLE_HOME[user.role] : '/'} variant="dark" icon={<ArrowLeft className="size-4" aria-hidden="true" />}>
            Go home
          </ButtonLink>
          <ButtonLink to="/menu" variant="secondary">
            Browse the menu
          </ButtonLink>
        </div>
      </div>
    </div>
  )
}
