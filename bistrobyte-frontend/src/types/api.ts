/**
 * Types mirroring the BistroByte backend DTOs exactly (source of truth: the
 * Spring Boot services in this repository). Java BigDecimal arrives as a JSON
 * number; java.time.LocalDateTime arrives as an ISO string without a zone.
 */

// ---- User Service (soa.entity.Role, soa.dto.*) ---------------------------------

export const ROLES = ['CUSTOMER', 'STAFF', 'ADMIN'] as const
export type Role = (typeof ROLES)[number]

/** POST /api/users/register body. `role` exists on the backend DTO but is deliberately never sent. */
export interface RegisterRequest {
  username: string
  email: string
  password: string
}

/** POST /api/users/login body. */
export interface LoginRequest {
  username: string
  password: string
}

/** POST /api/users/login response (soa.dto.AuthResponse). */
export interface AuthResponse {
  token: string
  username: string
  role: string
}

/** soa.dto.UserResponse */
export interface UserResponse {
  id: number
  username: string
  email: string
  role: Role
  createdAt: string
}

// ---- Menu Service (soa.entity.Category, soa.dto.*) -----------------------------

export const CATEGORIES = ['STARTER', 'MAIN_COURSE', 'BEVERAGE', 'DESSERT', 'SIDE'] as const
export type Category = (typeof CATEGORIES)[number]

/** soa.dto.MenuItemResponse */
export interface MenuItem {
  id: number
  name: string
  description: string | null
  category: Category
  price: number
  available: boolean
  preparationTime: number
  createdAt: string | null
  updatedAt: string | null
}

/** POST /api/menu and PUT /api/menu/{id} body (soa.dto.MenuItemRequest). */
export interface MenuItemRequest {
  name: string
  description?: string
  category: Category
  price: number
  available?: boolean
  preparationTime: number
}

/** PATCH /api/menu/{id}/availability body (soa.dto.AvailabilityRequest). */
export interface AvailabilityRequest {
  available: boolean
}

/** Query parameters supported by GET /api/menu. */
export interface MenuQuery {
  available?: boolean
  category?: Category
}

// ---- Order Service (soa.entity.OrderChannel/OrderStatus/ChefType, soa.dto.*) ---

export const ORDER_CHANNELS = ['DINE_IN', 'TAKEAWAY', 'DELIVERY'] as const
export type OrderChannel = (typeof ORDER_CHANNELS)[number]

export const CHEF_TYPES = ['ANY', 'INDIAN', 'CHINESE', 'CONTINENTAL', 'ITALIAN', 'PASTRY'] as const
export type ChefType = (typeof CHEF_TYPES)[number]

export const ORDER_STATUSES = [
  'PLACED',
  'CONFIRMED',
  'PREPARING',
  'READY_FOR_PICKUP',
  'OUT_FOR_DELIVERY',
  'DELIVERED',
  'CANCELLED',
] as const
export type OrderStatus = (typeof ORDER_STATUSES)[number]

/** soa.dto.OrderItemRequest */
export interface OrderItemRequest {
  menuItemId: number
  quantity: number
}

/** POST /api/orders body (soa.dto.CreateOrderRequest). */
export interface CreateOrderRequest {
  channel: OrderChannel
  chefType?: ChefType
  loyaltyPointsToRedeem?: number
  items: OrderItemRequest[]
  tableNumber?: number
  deliveryAddress?: string
  specialInstructions?: string
}

/** soa.dto.OrderItemResponse */
export interface OrderItem {
  id: number
  menuItemId: number
  menuItemName: string
  unitPrice: number
  quantity: number
  subtotal: number
}

/** soa.dto.OrderResponse */
export interface Order {
  id: number
  orderNumber: string
  customerUsername: string
  channel: OrderChannel
  status: OrderStatus
  chefType?: ChefType | null
  subtotal?: number | null
  loyaltyPointsRedeemed?: number | null
  loyaltyDiscount?: number | null
  totalAmount: number
  tableNumber: number | null
  deliveryAddress: string | null
  specialInstructions: string | null
  items: OrderItem[]
  createdAt: string
  updatedAt: string | null
}

/** PATCH /api/orders/{id}/status body (soa.dto.OrderStatusUpdateRequest). */
export interface OrderStatusUpdateRequest {
  status: OrderStatus
}

/** soa.dto.OrderTrackingResponse */
export interface OrderTracking {
  orderNumber: string
  currentStatus: OrderStatus
  channel: OrderChannel
  estimatedMinutesRemaining: number | null
  progressTimeline: string[]
  lastUpdated: string | null
}

/** Query parameters supported by GET /api/orders. */
export interface OrderQuery {
  status?: OrderStatus
  channel?: OrderChannel
}

// ---- Loyalty (soa.dto.LoyaltyBalanceResponse / LoyaltyTransactionResponse) ----

export interface LoyaltyBalance {
  points: number
  pointValue: number
  currency: string
}

export type LoyaltyTransactionType = 'EARNED' | 'REDEEMED'

export interface LoyaltyTransaction {
  id: number
  orderId: number | null
  orderNumber: string | null
  type: LoyaltyTransactionType
  points: number
  description: string
  createdAt: string
}

// ---- Error bodies produced by the services' GlobalExceptionHandler ---------------

export interface BackendErrorBody {
  timestamp?: string
  status?: number
  error?: string
  message?: string
  /** Bean-validation failures: field name -> message. */
  details?: Record<string, string>
  path?: string
}
