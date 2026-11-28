import { zodResolver } from '@hookform/resolvers/zod'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { z } from 'zod'
import { isApiError } from '../api/errors'
import { menuApi } from '../api/menuApi'
import { CATEGORIES, type MenuItem } from '../types/api'
import { CATEGORY_LABELS } from '../utils/format'
import { EMPTY_MENU_ITEM_FORM, menuItemToFormValues, toMenuItemRequest, type MenuItemFormValues } from '../utils/menuRequest'
import { Button } from './ui/Button'
import { InlineAlert } from './ui/Feedback'
import { SelectField, TextAreaField, TextField } from './ui/Field'
import { Modal } from './ui/Modal'

// Mirrors soa.dto.MenuItemRequest + the menu_items columns:
// name @NotBlank, description ≤1000, category @NotNull, price ≥0.01 (numeric 10,2),
// preparationTime @Min(1), available defaults to true.
const schema = z.object({
  name: z.string().trim().min(1, 'Name is required').max(255, 'Keep the name under 255 characters'),
  description: z.string().trim().max(1000, 'Keep the description under 1,000 characters'),
  category: z.enum(CATEGORIES, { message: 'Choose a category' }),
  price: z
    .string()
    .trim()
    .min(1, 'Price is required')
    .regex(/^\d{1,8}(\.\d{1,2})?$/, 'Enter a price like 249 or 249.50')
    .refine((v) => Number(v) >= 0.01, 'Price must be greater than zero'),
  preparationTime: z
    .string()
    .trim()
    .min(1, 'Preparation time is required')
    .regex(/^\d+$/, 'Enter whole minutes')
    .refine((v) => Number(v) >= 1 && Number(v) <= 2_147_483_647, 'Preparation time must be at least 1 minute'),
  available: z.boolean(),
}) satisfies z.ZodType<MenuItemFormValues>

interface MenuItemFormModalProps {
  /** null = create a new item. Mount a fresh instance for each edit session. */
  item: MenuItem | null
  onClose: () => void
  onSaved: (item: MenuItem, created: boolean) => void
}

export function MenuItemFormModal({ item, onClose, onSaved }: MenuItemFormModalProps) {
  const [formError, setFormError] = useState<string | null>(null)
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<MenuItemFormValues>({
    resolver: zodResolver(schema),
    defaultValues: item ? menuItemToFormValues(item) : EMPTY_MENU_ITEM_FORM,
  })

  const onSubmit = handleSubmit(async (values) => {
    setFormError(null)
    const body = toMenuItemRequest(values)
    try {
      const saved = item ? await menuApi.update(item.id, body) : await menuApi.create(body)
      onSaved(saved, item === null)
    } catch (error) {
      if (isApiError(error)) {
        for (const [field, message] of Object.entries(error.fieldErrors)) {
          if (field in EMPTY_MENU_ITEM_FORM) setError(field as keyof MenuItemFormValues, { message })
        }
        setFormError(error.message)
      } else {
        setFormError('Saving failed. Please try again.')
      }
    }
  })

  return (
    <Modal
      open
      onClose={onClose}
      busy={isSubmitting}
      size="lg"
      title={item ? `Edit ${item.name}` : 'New menu item'}
      description={
        item ? `Menu item #${item.id}. Saving replaces all fields (PUT /api/menu/${item.id}).` : 'Adds a dish to the live menu (POST /api/menu).'
      }
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={isSubmitting}>
            Cancel
          </Button>
          <Button type="submit" form="menu-item-form" loading={isSubmitting}>
            {item ? 'Save changes' : 'Create item'}
          </Button>
        </>
      }
    >
      <form id="menu-item-form" onSubmit={onSubmit} noValidate className="space-y-5">
        {formError && <InlineAlert title="The menu service rejected this change">{formError}</InlineAlert>}
        <TextField label="Name" required error={errors.name?.message} {...register('name')} />
        <TextAreaField label="Description" hint="Optional. Up to 1,000 characters." error={errors.description?.message} {...register('description')} />
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-3">
          <SelectField label="Category" required error={errors.category?.message} {...register('category')}>
            {CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {CATEGORY_LABELS[c]}
              </option>
            ))}
          </SelectField>
          <TextField label="Price" required inputMode="decimal" placeholder="0.00" error={errors.price?.message} {...register('price')} />
          <TextField
            label="Prep time (min)"
            required
            inputMode="numeric"
            placeholder="15"
            error={errors.preparationTime?.message}
            {...register('preparationTime')}
          />
        </div>
        <label className="flex items-center gap-3 rounded-2xl border border-cream-300 bg-cream-100/60 px-4 py-3">
          <input type="checkbox" className="size-4.5 accent-ember-600" {...register('available')} />
          <span>
            <span className="block text-sm font-semibold text-ink-900">Available to order</span>
            <span className="block text-xs text-ink-500">Unchecked items show as sold out and can't be added to carts.</span>
          </span>
        </label>
      </form>
    </Modal>
  )
}
