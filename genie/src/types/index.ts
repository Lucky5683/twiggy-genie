export interface User {
  id: number
  email: string
  name: string
  default_city: string
  default_address: string | null
  dietary_preference: 'veg' | 'jain' | 'egg' | 'nonveg' | null
  allergens: string[]
  role?: string
  managed_restaurant_id?: string | null
}

export interface CatalogMeta {
  cities: string[]
  cuisines: string[]
}

export interface Restaurant {
  id: string
  name: string
  city: string
  cuisine: string
  description: string
  lat: number
  lng: number
  rating: number
  open_hours: string
  is_open: boolean
  price_band: number
  estimated_travel_minutes: number | null
  eta_note: string | null
}

export interface Dish {
  id: string
  restaurant_id: string
  restaurant_name: string | null
  restaurant_city: string | null
  restaurant_cuisine: string | null
  restaurant_is_open: boolean | null
  name: string
  veg_type: 'veg' | 'egg' | 'nonveg'
  jain_friendly: boolean
  spice_level: number
  allergens: string[] | null
  price: number
  prep_minutes: number
  rating: number
  estimated_eta_minutes: number | null
  safety_status: string | null
  safety_reason: string | null
}

export interface CartItem {
  id: number
  dish_id: string
  dish_name: string
  veg_type: string
  jain_friendly: boolean
  allergens: string[] | null
  quantity: number
  unit_price: number
  line_total: number
  prep_minutes: number
}

export interface Cart {
  id: number
  user_id: number
  restaurant_id: string | null
  restaurant_name: string | null
  restaurant_city: string | null
  restaurant_is_open: boolean | null
  delivery_address: string | null
  delivery_city: string | null
  items: CartItem[]
  item_count: number
  subtotal: number
  delivery_fee: number
  taxes: number
  discount: number
  total_amount: number
  estimated_eta_minutes: number | null
  eta_note: string | null
}

export interface IncompatibleItem {
  dish_id: string
  dish_name: string
  veg_type: string
  allergens: string[] | null
  reason: string
}

export interface CheckoutPreview {
  can_checkout: boolean
  requires_high_value_reconfirmation: boolean
  warnings: string[]
  blocking_reasons: string[]
  incompatible_items?: IncompatibleItem[]
  restaurant_id: string | null
  restaurant_name: string | null
  items: CartItem[]
  subtotal: number
  delivery_fee: number
  taxes: number
  discount: number
  total_amount: number
  delivery_address: string | null
  delivery_city: string | null
  estimated_eta_minutes: number | null
  is_exact_eta?: boolean
  eta_note: string | null
  dietary_and_allergen_status: string
}

export interface OrderItem {
  id: number
  dish_id: string
  dish_name: string
  quantity: number
  unit_price: number
  line_total: number
}

export interface OrderStatusHistory {
  id: number
  status: string
  note: string | null
  created_at: string
}

export interface Order {
  id: string
  user_id: number
  customer_name?: string | null
  customer_email?: string | null
  restaurant_id: string
  restaurant_name: string | null
  status: string
  subtotal: number
  delivery_fee: number
  taxes: number
  discount: number
  total_amount: number
  delivery_address: string
  delivery_city: string
  estimated_eta_minutes: number | null
  dietary_notes: string | null
  can_cancel?: boolean
  created_at: string
  updated_at: string
  items: OrderItem[]
  status_history: OrderStatusHistory[]
}

export interface ToolExecutionEvent {
  tool: string
  status: string
  summary: string
  args?: Record<string, unknown>
}

export interface ChatMessage {
  id: string
  role: 'user' | 'assistant'
  content: string
  tools?: ToolExecutionEvent[]
  checkoutPreview?: CheckoutPreview | null
  awaitingConfirmation?: boolean
  placedOrder?: Order | null
  isStreaming?: boolean
}
