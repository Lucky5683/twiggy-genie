import type {
  Cart,
  CatalogMeta,
  CheckoutPreview,
  Dish,
  Order,
  Restaurant,
  ToolExecutionEvent,
  User,
} from '../types'

const API_BASE = import.meta.env.VITE_API_BASE_URL || ''

let authToken: string | null = localStorage.getItem('twiggy_genie_token')

export function setToken(token: string | null) {
  authToken = token
  if (token) {
    localStorage.setItem('twiggy_genie_token', token)
  } else {
    localStorage.removeItem('twiggy_genie_token')
  }
}

export function getToken(): string | null {
  return authToken
}

async function apiFetch<T>(path: string, init: RequestInit = {}): Promise<T> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...((init.headers as Record<string, string>) || {}),
  }
  if (authToken) {
    headers['Authorization'] = `Bearer ${authToken}`
  }

  let res: Response
  try {
    res = await fetch(`${API_BASE}${path}`, { ...init, headers })
  } catch (err) {
    const reason = err instanceof Error ? err.message : 'Network failure'
    throw new Error(
      `Unable to reach Twiggy Genie API (${API_BASE || 'via /api proxy'}): ${reason}. Ensure the FastAPI backend is running on port 8000.`,
    )
  }

  if (!res.ok) {
    let detail = `HTTP ${res.status} (${res.statusText || 'Request failed'})`
    try {
      const errBody = await res.json()
      if (errBody?.detail) detail = `HTTP ${res.status}: ${errBody.detail}`
    } catch {
      // ignore non-json error
    }
    throw new Error(detail)
  }
  return res.json() as Promise<T>
}

export async function getDemoToken(): Promise<{ access_token: string; user: User }> {
  const data = await apiFetch<{ access_token: string; user: User }>('/api/auth/demo-token', {
    method: 'POST',
  })
  setToken(data.access_token)
  return data
}

export async function loginUser(
  email: string,
  password: string,
): Promise<{ access_token: string; user: User }> {
  return apiFetch<{ access_token: string; user: User }>('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email, password }),
  })
}

export async function getMe(): Promise<User> {
  return apiFetch<User>('/api/auth/me')
}

export async function updateProfile(payload: {
  default_city?: string
  default_address?: string
  dietary_preference?: string | null
  allergens?: string[]
}): Promise<User> {
  return apiFetch<User>('/api/auth/me', {
    method: 'PATCH',
    body: JSON.stringify(payload),
  })
}

export async function fetchCatalogMeta(): Promise<CatalogMeta> {
  return apiFetch<CatalogMeta>('/api/restaurants/meta')
}

export async function fetchRestaurants(params: {
  query?: string
  city?: string
  cuisine?: string
  only_open?: boolean
  min_rating?: number
  limit?: number
  offset?: number
}): Promise<Restaurant[]> {
  const sp = new URLSearchParams()
  if (params.query) sp.set('query', params.query)
  if (params.city) sp.set('city', params.city)
  if (params.cuisine) sp.set('cuisine', params.cuisine)
  if (params.only_open !== undefined) sp.set('only_open', String(params.only_open))
  if (params.min_rating !== undefined) sp.set('min_rating', String(params.min_rating))
  if (params.limit !== undefined) sp.set('limit', String(params.limit))
  if (params.offset !== undefined) sp.set('offset', String(params.offset))
  return apiFetch<Restaurant[]>(`/api/restaurants?${sp.toString()}`)
}

export async function fetchRestaurantMenu(
  restaurantId: string,
  params: {
    diet?: string | null
    allergens?: string[]
  } = {},
): Promise<Dish[]> {
  const sp = new URLSearchParams()
  if (params.diet) sp.set('diet', params.diet)
  if (params.allergens) {
    for (const a of params.allergens) sp.append('allergens', a)
  }
  const qs = sp.toString()
  return apiFetch<Dish[]>(`/api/restaurants/${encodeURIComponent(restaurantId)}/menu${qs ? `?${qs}` : ''}`)
}

export async function fetchDishes(params: {
  query?: string
  city?: string
  cuisine?: string
  restaurant_id?: string
  diet?: string | null
  allergens?: string[]
  max_price?: number
  min_spice?: number
  max_eta_minutes?: number
  only_open?: boolean
  limit?: number
  offset?: number
}): Promise<Dish[]> {
  const sp = new URLSearchParams()
  if (params.query) sp.set('query', params.query)
  if (params.city) sp.set('city', params.city)
  if (params.cuisine) sp.set('cuisine', params.cuisine)
  if (params.restaurant_id) sp.set('restaurant_id', params.restaurant_id)
  if (params.diet) sp.set('diet', params.diet)
  if (params.allergens) {
    for (const a of params.allergens) sp.append('allergens', a)
  }
  if (params.max_price !== undefined) sp.set('max_price', String(params.max_price))
  if (params.min_spice !== undefined) sp.set('min_spice', String(params.min_spice))
  if (params.max_eta_minutes !== undefined) sp.set('max_eta_minutes', String(params.max_eta_minutes))
  if (params.only_open !== undefined) sp.set('only_open', String(params.only_open))
  if (params.limit !== undefined) sp.set('limit', String(params.limit))
  if (params.offset !== undefined) sp.set('offset', String(params.offset))
  return apiFetch<Dish[]>(`/api/dishes?${sp.toString()}`)
}

export async function fetchCart(): Promise<Cart> {
  return apiFetch<Cart>('/api/cart')
}

export async function addCartItem(
  dishId: string,
  quantity = 1,
  replaceRestaurantIfDifferent = false,
): Promise<Cart> {
  return apiFetch<Cart>('/api/cart/items', {
    method: 'POST',
    body: JSON.stringify({
      dish_id: dishId,
      quantity,
      replace_restaurant_if_different: replaceRestaurantIfDifferent,
    }),
  })
}

export async function updateCartItemQty(dishId: string, quantity: number): Promise<Cart> {
  return apiFetch<Cart>(`/api/cart/items/${encodeURIComponent(dishId)}`, {
    method: 'PATCH',
    body: JSON.stringify({ quantity }),
  })
}

export async function removeCartItem(dishId: string): Promise<Cart> {
  return apiFetch<Cart>(`/api/cart/items/${encodeURIComponent(dishId)}`, {
    method: 'DELETE',
  })
}

export async function clearCart(): Promise<Cart> {
  return apiFetch<Cart>('/api/cart', { method: 'DELETE' })
}

export async function setCartDelivery(deliveryAddress: string, deliveryCity?: string): Promise<Cart> {
  return apiFetch<Cart>('/api/cart/delivery', {
    method: 'PUT',
    body: JSON.stringify({ delivery_address: deliveryAddress, delivery_city: deliveryCity }),
  })
}

export async function previewCheckout(payload: {
  delivery_address?: string
  delivery_city?: string
  excluded_allergens?: string[]
  dietary_preference?: string | null
}): Promise<CheckoutPreview> {
  return apiFetch<CheckoutPreview>('/api/orders/preview', {
    method: 'POST',
    body: JSON.stringify(payload),
  })
}

export async function placeOrder(payload: {
  confirmed: boolean
  high_value_confirmed?: boolean
  delivery_address?: string
  delivery_city?: string
  idempotency_key?: string
}): Promise<Order> {
  return apiFetch<Order>('/api/orders', {
    method: 'POST',
    body: JSON.stringify(payload),
  })
}

export async function fetchOrders(): Promise<Order[]> {
  return apiFetch<Order[]>('/api/orders')
}

export async function advanceOrder(orderId: string, targetStatus?: string): Promise<Order> {
  return apiFetch<Order>(`/api/orders/${encodeURIComponent(orderId)}/advance`, {
    method: 'POST',
    body: JSON.stringify(targetStatus ? { target_status: targetStatus } : {}),
  })
}

export async function fetchOperatorOrders(operatorToken: string): Promise<Order[]> {
  return apiFetch<Order[]>('/api/operator/orders', {
    headers: { Authorization: `Bearer ${operatorToken}` },
  })
}

export async function operatorAdvanceOrder(
  operatorToken: string,
  orderId: string,
  targetStatus?: string,
): Promise<Order> {
  return apiFetch<Order>(`/api/operator/orders/${encodeURIComponent(orderId)}/advance`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${operatorToken}` },
    body: JSON.stringify(targetStatus ? { target_status: targetStatus } : {}),
  })
}

export async function cancelOrder(orderId: string): Promise<Order> {
  return apiFetch<Order>(`/api/orders/${encodeURIComponent(orderId)}/cancel`, {
    method: 'POST',
    body: JSON.stringify({ reason: 'Cancelled by user in Twiggy Genie' }),
  })
}

export interface StreamCallbacks {
  onStatus?: (message: string) => void
  onTool?: (tool: ToolExecutionEvent) => void
  onToken?: (text: string) => void
  onDone?: (payload: {
    reply: string
    tools_executed: ToolExecutionEvent[]
    needs_clarification: boolean
    awaiting_confirmation: boolean
    checkout_preview: CheckoutPreview | null
    placed_order: Order | null
  }) => void
}

export async function streamAgentChat(
  payload: {
    message: string
    history: { role: 'user' | 'assistant'; content: string }[]
    city?: string
    delivery_address?: string
    diet?: string | null
    allergens?: string[]
    confirm_order?: boolean
    high_value_confirmed?: boolean
  },
  callbacks: StreamCallbacks,
): Promise<void> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
  }
  if (authToken) {
    headers['Authorization'] = `Bearer ${authToken}`
  }

  const res = await fetch(`${API_BASE}/api/agent/chat/stream`, {
    method: 'POST',
    headers,
    body: JSON.stringify(payload),
  })

  if (!res.ok || !res.body) {
    throw new Error(`Chat stream failed (${res.status})`)
  }

  const reader = res.body.getReader()
  const decoder = new TextDecoder()
  let buffer = ''

  while (true) {
    const { value, done } = await reader.read()
    if (done) break
    buffer += decoder.decode(value, { stream: true })

    const events = buffer.split('\n\n')
    buffer = events.pop() || ''

    for (const raw of events) {
      let eventType = 'message'
      let dataLine = ''
      for (const line of raw.split('\n')) {
        if (line.startsWith('event:')) eventType = line.slice(6).trim()
        if (line.startsWith('data:')) dataLine += line.slice(5).trim()
      }
      if (!dataLine) continue
      const parsed = JSON.parse(dataLine)
      if (eventType === 'status') callbacks.onStatus?.(parsed.message)
      else if (eventType === 'tool') callbacks.onTool?.(parsed)
      else if (eventType === 'token') callbacks.onToken?.(parsed.text)
      else if (eventType === 'done') callbacks.onDone?.(parsed)
    }
  }
}
