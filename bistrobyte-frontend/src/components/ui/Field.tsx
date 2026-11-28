import { CircleAlert, Eye, EyeOff } from 'lucide-react'
import { useId, useState, type ComponentProps, type ReactNode } from 'react'
import { cn } from '../../utils/format'

const CONTROL =
  'block w-full rounded-xl border bg-cream-50 px-3.5 text-sm text-ink-900 shadow-[inset_0_1px_0_rgb(28_26_23/0.03)] transition placeholder:text-ink-400 focus:border-ember-500 focus:ring-4 focus:ring-ember-100 focus:outline-none disabled:cursor-not-allowed disabled:opacity-60'

function controlClass(invalid: boolean, extra?: string) {
  return cn(CONTROL, invalid ? 'border-chili-600 focus:border-chili-600 focus:ring-chili-50' : 'border-cream-300 hover:border-ink-300', extra)
}

interface FieldShellProps {
  id: string
  label: string
  hint?: ReactNode
  error?: string
  required?: boolean
  children: ReactNode
  labelHidden?: boolean
}

function FieldShell({ id, label, hint, error, required, children, labelHidden }: FieldShellProps) {
  return (
    <div className="space-y-1.5">
      <label htmlFor={id} className={cn('block text-sm font-semibold text-ink-800', labelHidden && 'sr-only')}>
        {label}
        {required && (
          <span className="text-ember-600" aria-hidden="true">
            {' '}
            *
          </span>
        )}
      </label>
      {children}
      {error ? (
        <p id={`${id}-error`} className="flex items-start gap-1.5 text-sm font-medium text-chili-600">
          <CircleAlert className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
          {error}
        </p>
      ) : hint ? (
        <p id={`${id}-hint`} className="text-xs text-ink-500">
          {hint}
        </p>
      ) : null}
    </div>
  )
}

function describedBy(id: string, error?: string, hint?: ReactNode) {
  return error ? `${id}-error` : hint ? `${id}-hint` : undefined
}

interface TextFieldProps extends ComponentProps<'input'> {
  label: string
  hint?: ReactNode
  error?: string
  icon?: ReactNode
  labelHidden?: boolean
}

export function TextField({ label, hint, error, icon, labelHidden, className, id: idProp, required, ...input }: TextFieldProps) {
  const autoId = useId()
  const id = idProp ?? autoId
  return (
    <FieldShell id={id} label={label} hint={hint} error={error} required={required} labelHidden={labelHidden}>
      <div className="relative">
        {icon && (
          <span className="pointer-events-none absolute inset-y-0 left-3.5 flex items-center text-ink-400">{icon}</span>
        )}
        <input
          id={id}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy(id, error, hint)}
          aria-required={required || undefined}
          className={controlClass(Boolean(error), cn('h-11', icon ? 'pl-10' : undefined, className))}
          {...input}
        />
      </div>
    </FieldShell>
  )
}

export function PasswordField({ label, hint, error, className, id: idProp, required, ...input }: Omit<TextFieldProps, 'type' | 'icon'>) {
  const autoId = useId()
  const id = idProp ?? autoId
  const [visible, setVisible] = useState(false)
  return (
    <FieldShell id={id} label={label} hint={hint} error={error} required={required}>
      <div className="relative">
        <input
          id={id}
          type={visible ? 'text' : 'password'}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy(id, error, hint)}
          aria-required={required || undefined}
          className={controlClass(Boolean(error), cn('h-11 pr-12', className))}
          {...input}
        />
        <button
          type="button"
          onClick={() => setVisible((v) => !v)}
          className="absolute inset-y-0 right-1 my-1 flex w-10 items-center justify-center rounded-lg text-ink-500 transition hover:bg-cream-200 hover:text-ink-900"
          aria-label={visible ? 'Hide password' : 'Show password'}
          aria-pressed={visible}
          aria-controls={id}
        >
          {visible ? <EyeOff className="size-4" aria-hidden="true" /> : <Eye className="size-4" aria-hidden="true" />}
        </button>
      </div>
    </FieldShell>
  )
}

interface TextAreaFieldProps extends ComponentProps<'textarea'> {
  label: string
  hint?: ReactNode
  error?: string
}

export function TextAreaField({ label, hint, error, className, id: idProp, required, ...textarea }: TextAreaFieldProps) {
  const autoId = useId()
  const id = idProp ?? autoId
  return (
    <FieldShell id={id} label={label} hint={hint} error={error} required={required}>
      <textarea
        id={id}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy(id, error, hint)}
        aria-required={required || undefined}
        className={controlClass(Boolean(error), cn('min-h-24 resize-y py-3 leading-relaxed', className))}
        {...textarea}
      />
    </FieldShell>
  )
}

interface SelectFieldProps extends ComponentProps<'select'> {
  label: string
  hint?: ReactNode
  error?: string
  labelHidden?: boolean
}

export function SelectField({ label, hint, error, className, id: idProp, required, labelHidden, children, ...select }: SelectFieldProps) {
  const autoId = useId()
  const id = idProp ?? autoId
  return (
    <FieldShell id={id} label={label} hint={hint} error={error} required={required} labelHidden={labelHidden}>
      <select
        id={id}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy(id, error, hint)}
        aria-required={required || undefined}
        className={controlClass(Boolean(error), cn('h-11 appearance-none bg-[url("data:image/svg+xml,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%2020%2020%22%20fill%3D%22%236b645b%22%3E%3Cpath%20d%3D%22M5.5%207.5l4.5%204.5%204.5-4.5%22%20stroke%3D%22%236b645b%22%20stroke-width%3D%221.6%22%20fill%3D%22none%22%20stroke-linecap%3D%22round%22%2F%3E%3C%2Fsvg%3E")] bg-[length:18px] bg-[right_0.75rem_center] bg-no-repeat pr-10', className))}
        {...select}
      >
        {children}
      </select>
    </FieldShell>
  )
}
