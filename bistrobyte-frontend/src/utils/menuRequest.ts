import type { Category, MenuItem, MenuItemRequest } from '../types/api'

/** Form values for the admin menu item editor (text inputs keep raw strings). */
export interface MenuItemFormValues {
  name: string
  description: string
  category: Category
  price: string
  preparationTime: string
  available: boolean
}

export const EMPTY_MENU_ITEM_FORM: MenuItemFormValues = {
  name: '',
  description: '',
  category: 'MAIN_COURSE',
  price: '',
  preparationTime: '',
  available: true,
}

export function menuItemToFormValues(item: MenuItem): MenuItemFormValues {
  return {
    name: item.name,
    description: item.description ?? '',
    category: item.category,
    price: item.price.toFixed(2),
    preparationTime: String(item.preparationTime),
    available: item.available,
  }
}

/** Builds the exact MenuItemRequest body. PUT replaces every field, so all are always sent. */
export function toMenuItemRequest(values: MenuItemFormValues): MenuItemRequest {
  const description = values.description.trim()
  return {
    name: values.name.trim(),
    ...(description ? { description } : {}),
    category: values.category,
    price: Number(values.price),
    available: values.available,
    preparationTime: Number(values.preparationTime),
  }
}
