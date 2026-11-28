import { zodResolver } from '@hookform/resolvers/zod'
import { AtSign, UserPlus, UserRound } from 'lucide-react'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { z } from 'zod'
import { authApi } from '../../api/authApi'
import { isApiError } from '../../api/errors'
import type { LoginRedirectState } from '../../components/RouteGuards'
import { Button } from '../../components/ui/Button'
import { InlineAlert } from '../../components/ui/Feedback'
import { PasswordField, TextField } from '../../components/ui/Field'
import { useToast } from '../../context/ToastContext'
import { useDocumentTitle } from '../../hooks/useDocumentTitle'

// Mirrors soa.dto.RegisterRequest: username 3–50 chars, valid email, password ≥ 6 chars.
const schema = z
  .object({
    username: z
      .string()
      .trim()
      .min(3, 'Username must be at least 3 characters')
      .max(50, 'Username must be 50 characters or fewer'),
    email: z.string().trim().min(1, 'Email is required').pipe(z.email('Enter a valid email address')),
    password: z.string().min(6, 'Password must be at least 6 characters'),
    confirmPassword: z.string().min(1, 'Please confirm your password'),
  })
  .refine((v) => v.password === v.confirmPassword, {
    path: ['confirmPassword'],
    message: 'Passwords do not match',
  })

type RegisterValues = z.infer<typeof schema>

export default function RegisterPage() {
  useDocumentTitle('Create account')
  const { notify } = useToast()
  const navigate = useNavigate()
  const location = useLocation()
  const from = (location.state as LoginRedirectState | null)?.from
  const [formError, setFormError] = useState<string | null>(null)

  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<RegisterValues>({
    resolver: zodResolver(schema),
    defaultValues: { username: '', email: '', password: '', confirmPassword: '' },
  })

  const onSubmit = handleSubmit(async ({ username, email, password }) => {
    setFormError(null)
    try {
      const created = await authApi.register({ username, email, password })
      notify({ tone: 'success', title: 'Account created', description: 'Please sign in to continue.' })
      // Registration does not return a token — the user signs in separately.
      navigate('/login', { replace: true, state: { username: created.username, from } })
    } catch (error) {
      if (!isApiError(error)) {
        setFormError('Registration failed. Please try again.')
        return
      }
      if (error.kind === 'validation') {
        for (const [field, message] of Object.entries(error.fieldErrors)) {
          if (field === 'username' || field === 'email' || field === 'password') setError(field, { message })
        }
        setFormError('Please fix the highlighted fields.')
        return
      }
      if (error.kind === 'conflict') {
        if (/username/i.test(error.message)) setError('username', { message: 'That username is already taken' })
        else if (/email/i.test(error.message)) setError('email', { message: 'That email is already registered' })
      }
      setFormError(error.message)
    }
  })

  return (
    <div>
      <p className="eyebrow">Join BistroByte</p>
      <h1 className="mt-2 font-display text-4xl font-semibold tracking-tight text-ink-900">Create your account</h1>
      <p className="mt-2 text-ink-500">Order dine-in, takeaway or delivery and keep every order in one place.</p>

      {formError && (
        <InlineAlert className="mt-6" title="We couldn't create your account">
          {formError}
        </InlineAlert>
      )}

      <form onSubmit={onSubmit} noValidate className="mt-6 space-y-5">
        <TextField
          label="Username"
          autoComplete="username"
          autoCapitalize="none"
          spellCheck={false}
          required
          hint="3–50 characters. You'll use this to sign in."
          icon={<UserRound className="size-4" aria-hidden="true" />}
          error={errors.username?.message}
          {...register('username')}
        />
        <TextField
          label="Email"
          type="email"
          autoComplete="email"
          required
          icon={<AtSign className="size-4" aria-hidden="true" />}
          error={errors.email?.message}
          {...register('email')}
        />
        <PasswordField
          label="Password"
          autoComplete="new-password"
          required
          hint="At least 6 characters."
          error={errors.password?.message}
          {...register('password')}
        />
        <PasswordField
          label="Confirm password"
          autoComplete="new-password"
          required
          error={errors.confirmPassword?.message}
          {...register('confirmPassword')}
        />
        <Button type="submit" size="lg" className="w-full" loading={isSubmitting} icon={<UserPlus className="size-4.5" aria-hidden="true" />}>
          {isSubmitting ? 'Creating account…' : 'Create account'}
        </Button>
      </form>

      <p className="mt-8 text-center text-sm text-ink-500">
        Already have an account?{' '}
        <Link to="/login" state={{ from }} className="font-bold text-ember-700 underline-offset-4 hover:underline">
          Sign in
        </Link>
      </p>
    </div>
  )
}
