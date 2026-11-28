import { ArrowLeft, ShieldX } from 'lucide-react'
import { Logo } from '../components/ui/Brand'
import { ButtonLink } from '../components/ui/Button'
import { useAuth } from '../context/AuthContext'
import { ROLE_HOME } from '../utils/redirect'
import { useDocumentTitle } from '../hooks/useDocumentTitle'
import type { Role } from '../types/api'
import { ROLE_LABELS } from '../utils/format'

export default function AccessDeniedPage({
  requiredRoles,
  standalone = false,
}: {
  requiredRoles?: readonly Role[]
  /** Rendered outside any layout (e.g. by a dashboard route guard): add minimal chrome. */
  standalone?: boolean
}) {
  useDocumentTitle('Access denied')
  const { user } = useAuth()
  const home = user ? ROLE_HOME[user.role] : '/'

  const content = (
    <div className="flex min-h-[70dvh] items-center justify-center bg-cream-100 px-4 py-16">
      <div className="w-full max-w-lg animate-rise text-center">
        <span className="mx-auto flex size-16 items-center justify-center rounded-2xl bg-chili-50 text-chili-600 ring-1 ring-chili-100">
          <ShieldX className="size-7" aria-hidden="true" />
        </span>
        <p className="eyebrow mt-6">403 · Access denied</p>
        <h1 className="mt-2 font-display text-4xl font-semibold tracking-tight text-ink-900">This area isn't part of your role</h1>
        <p className="mt-3 text-ink-500">
          {user ? (
            <>
              You're signed in as <strong className="text-ink-800">{user.username}</strong> ({ROLE_LABELS[user.role]}).{' '}
            </>
          ) : null}
          {requiredRoles && requiredRoles.length > 0
            ? `This page is available to: ${requiredRoles.map((r) => ROLE_LABELS[r]).join(', ')}.`
            : 'Your account does not have permission to open this page.'}
        </p>
        <div className="mt-8 flex justify-center">
          <ButtonLink to={home} variant="dark" icon={<ArrowLeft className="size-4" aria-hidden="true" />}>
            Back to my home
          </ButtonLink>
        </div>
      </div>
    </div>
  )

  if (!standalone) return content
  return (
    <div className="min-h-dvh bg-cream-100">
      <header className="mx-auto flex h-16 max-w-7xl items-center px-4 sm:px-6 lg:px-8">
        <Logo />
      </header>
      <main id="main">{content}</main>
    </div>
  )
}
