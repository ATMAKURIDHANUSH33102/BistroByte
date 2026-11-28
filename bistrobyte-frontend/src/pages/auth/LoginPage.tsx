import { zodResolver } from '@hookform/resolvers/zod'
import { LogIn, UserRound } from 'lucide-react'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { z } from 'zod'
import { isApiError } from '../../api/errors'
import type { LoginRedirectState } from '../../components/RouteGuards'
import { Button } from '../../components/ui/Button'
import { InlineAlert } from '../../components/ui/Feedback'
import { PasswordField, TextField } from '../../components/ui/Field'
import { useAuth } from '../../context/AuthContext'
import { useToast } from '../../context/ToastContext'
import { useDocumentTitle } from '../../hooks/useDocumentTitle'
import { safeRedirect } from '../../utils/redirect'

// Mirrors soa.dto.LoginRequest (@NotBlank username, @NotBlank password).
const schema = z.object({
  username: z.string().trim().min(1, 'Enter your username'),
  password: z.string().min(1, 'Enter your password'),
})

type LoginValues = z.infer<typeof schema>

interface LoginLocationState extends LoginRedirectState {
  username?: string
}

export default function LoginPage() {
  useDocumentTitle('Sign in')
  const { login } = useAuth()
  const { notify } = useToast()
  const navigate = useNavigate()
  const location = useLocation()
  const state = (location.state ?? {}) as LoginLocationState
  const [formError, setFormError] = useState<string | null>(null)

  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<LoginValues>({
    resolver: zodResolver(schema),
    defaultValues: { username: state.username ?? '', password: '' },
  })

  const onSubmit = handleSubmit(async (values) => {
    setFormError(null)
    try {
      const user = await login(values)
      notify({ tone: 'success', title: `Welcome back, ${user.username}` })
      navigate(safeRedirect(state.from, user.role), { replace: true })
    } catch (error) {
      if (isApiError(error) && error.kind === 'validation') {
        for (const [field, message] of Object.entries(error.fieldErrors)) {
          if (field === 'username' || field === 'password') setError(field, { message })
        }
      }
      setFormError(
        isApiError(error)
          ? error.kind === 'unauthorized'
            ? 'That username and password combination is not recognised.'
            : error.message
          : 'Sign-in failed. Please try again.',
      )
    }
  })

  return (
    <div>
      <p className="eyebrow">Welcome back</p>
      <h1 className="mt-2 font-display text-4xl font-semibold tracking-tight text-ink-900">Sign in to BistroByte</h1>
      <p className="mt-2 text-ink-500">Customers, kitchen staff and administrators all sign in here.</p>

      <div className="mt-8 space-y-4">
        {state.reason === 'expired' && !formError && (
          <InlineAlert tone="warning" title="Your session expired">
            For your security, please sign in again to continue.
          </InlineAlert>
        )}
        {state.username && !formError && (
          <InlineAlert tone="success" title="Account created">
            Sign in with your new account to start ordering.
          </InlineAlert>
        )}
        {formError && <InlineAlert title="Couldn't sign you in">{formError}</InlineAlert>}
      </div>

      <form onSubmit={onSubmit} noValidate className="mt-6 space-y-5">
        <TextField
          label="Username"
          autoComplete="username"
          autoCapitalize="none"
          spellCheck={false}
          required
          icon={<UserRound className="size-4" aria-hidden="true" />}
          error={errors.username?.message}
          {...register('username')}
        />
        <PasswordField label="Password" autoComplete="current-password" required error={errors.password?.message} {...register('password')} />
        <Button type="submit" size="lg" className="w-full" loading={isSubmitting} icon={<LogIn className="size-4.5" aria-hidden="true" />}>
          {isSubmitting ? 'Signing in…' : 'Sign in'}
        </Button>
      </form>

      <p className="mt-8 text-center text-sm text-ink-500">
        New to BistroByte?{' '}
        <Link to="/register" state={{ from: state.from }} className="font-bold text-ember-700 underline-offset-4 hover:underline">
          Create a customer account
        </Link>
      </p>
    </div>
  )
}
