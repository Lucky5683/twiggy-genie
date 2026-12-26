import {
  ArrowLeft,
  CheckCircle2,
  ChefHat,
  Info,
  Loader2,
  LogOut,
  RefreshCw,
  Shield,
} from 'lucide-react'
import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react'
import {
  fetchOperatorOrders,
  loginUser,
  operatorAdvanceOrder,
} from '../services/api'
import type { Order, User } from '../types'
import { getStageLabel, OrderTimeline } from './OrderTimeline'

const OPERATOR_TOKEN_KEY = 'twiggy_genie_operator_token'

const NEXT_OPERATOR_ACTION: Record<string, { nextStatus: string; label: string }> = {
  PLACED: { nextStatus: 'CONFIRMED', label: 'Accept Order' },
  CONFIRMED: { nextStatus: 'PREPARING', label: 'Start Preparing' },
  PREPARING: { nextStatus: 'READY_FOR_PICKUP', label: 'Mark Ready for Pickup' },
  READY_FOR_PICKUP: { nextStatus: 'OUT_FOR_DELIVERY', label: 'Mark Out for Delivery' },
  OUT_FOR_DELIVERY: { nextStatus: 'DELIVERED', label: 'Mark Delivered' },
}

export function OperatorDashboard({ onBackToStore }: { onBackToStore: () => void }) {
  const [operatorToken, setOperatorToken] = useState<string | null>(() =>
    localStorage.getItem(OPERATOR_TOKEN_KEY),
  )
  const [operatorUser, setOperatorUser] = useState<User | null>(null)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [authBusy, setAuthBusy] = useState(false)
  const [authError, setAuthError] = useState<string | null>(null)

  const [orders, setOrders] = useState<Order[]>([])
  const [loading, setLoading] = useState(false)
  const [updatingOrderId, setUpdatingOrderId] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const inFlightRef = useRef<Set<string>>(new Set())

  const loadOrders = useCallback(async (token: string) => {
    setLoading(true)
    setError(null)
    try {
      const list = await fetchOperatorOrders(token)
      setOrders(list)
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Failed to load operator orders.'
      setError(msg)
      if (msg.includes('401') || msg.includes('403') || msg.toLowerCase().includes('privileges')) {
        localStorage.removeItem(OPERATOR_TOKEN_KEY)
        setOperatorToken(null)
      }
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    if (operatorToken) {
      loadOrders(operatorToken)
    }
  }, [operatorToken, loadOrders])

  const handleLogin = async (e: FormEvent) => {
    e.preventDefault()
    setAuthBusy(true)
    setAuthError(null)
    try {
      const res = await loginUser(email.trim(), password)
      if (res.user.role !== 'operator' && res.user.role !== 'admin') {
        setAuthError('This account does not have restaurant operator or admin permissions.')
        return
      }
      localStorage.setItem(OPERATOR_TOKEN_KEY, res.access_token)
      setOperatorToken(res.access_token)
      setOperatorUser(res.user)
      setPassword('')
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Operator sign-in failed.')
    } finally {
      setAuthBusy(false)
    }
  }

  const handleLogout = () => {
    localStorage.removeItem(OPERATOR_TOKEN_KEY)
    setOperatorToken(null)
    setOperatorUser(null)
    setOrders([])
  }

  const handleAdvance = async (order: Order) => {
    if (!operatorToken || inFlightRef.current.has(order.id)) return
    const action = NEXT_OPERATOR_ACTION[order.status]
    if (!action) return

    const confirmed = window.confirm(
      `Confirm action "${action.label}" for order ${order.id} (${order.restaurant_name || order.restaurant_id})?`,
    )
    if (!confirmed) return

    inFlightRef.current.add(order.id)
    setUpdatingOrderId(order.id)
    setError(null)
    try {
      const updated = await operatorAdvanceOrder(operatorToken, order.id, action.nextStatus)
      setOrders((prev) => prev.map((o) => (o.id === order.id ? updated : o)))
      await loadOrders(operatorToken)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update order status.')
    } finally {
      inFlightRef.current.delete(order.id)
      setUpdatingOrderId(null)
    }
  }

  return (
    <div className="min-h-screen bg-[#FAF8F5] text-stone-900">
      <header className="sticky top-0 z-20 border-b border-stone-200 bg-white">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3.5">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-700 text-white">
              <ChefHat className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-base font-extrabold text-stone-900">
                Twiggy Genie <span className="text-emerald-700">Operator</span>
              </h1>
              <p className="text-[11px] text-stone-500">Restaurant Order Management (Simulated)</p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onBackToStore}
              className="inline-flex items-center gap-1.5 rounded-xl border border-stone-200 px-3 py-1.5 text-xs font-semibold text-stone-700 hover:bg-stone-50"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Customer Storefront
            </button>
            {operatorToken && (
              <button
                type="button"
                onClick={handleLogout}
                className="inline-flex items-center gap-1.5 rounded-xl border border-stone-200 px-3 py-1.5 text-xs font-semibold text-stone-700 hover:bg-stone-50"
              >
                <LogOut className="h-3.5 w-3.5" />
                Sign Out
              </button>
            )}
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-8">
        <div className="mb-6 flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-900">
          <Info className="mt-0.5 h-4 w-4 shrink-0" />
          <span>
            This is a simulated restaurant operator console for demonstration. Order status changes
            update the local database and are not connected to live restaurant POS hardware.
          </span>
        </div>

        {!operatorToken ? (
          <div className="mx-auto max-w-md rounded-2xl border border-stone-200 bg-white p-6 shadow-sm">
            <div className="flex items-center gap-2 text-stone-900">
              <Shield className="h-5 w-5 text-emerald-700" />
              <h2 className="text-lg font-bold">Operator Sign In</h2>
            </div>
            <p className="mt-1 text-xs text-stone-500">
              Sign in with an authorized restaurant operator or demo admin account.
            </p>

            {authError && (
              <div className="mt-4 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
                {authError}
              </div>
            )}

            <form onSubmit={handleLogin} className="mt-4 space-y-3">
              <div>
                <label className="block text-xs font-semibold text-stone-700">Operator Email</label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="operator@twiggygenie.local"
                  className="mt-1 w-full rounded-xl border border-stone-200 bg-stone-50 px-3.5 py-2 text-sm outline-none focus:border-emerald-600 focus:bg-white"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-stone-700">Password</label>
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter operator password"
                  className="mt-1 w-full rounded-xl border border-stone-200 bg-stone-50 px-3.5 py-2 text-sm outline-none focus:border-emerald-600 focus:bg-white"
                />
              </div>
              <button
                type="submit"
                disabled={authBusy}
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-700 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-emerald-800 disabled:opacity-50"
              >
                {authBusy && <Loader2 className="h-4 w-4 animate-spin" />}
                Sign In to Operator Console
              </button>
            </form>
          </div>
        ) : (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-xl font-bold text-stone-900">Incoming Orders</h2>
                {operatorUser && (
                  <p className="text-xs text-stone-500">
                    Signed in as {operatorUser.name} ({operatorUser.role}
                    {operatorUser.managed_restaurant_id
                      ? ` • ${operatorUser.managed_restaurant_id}`
                      : ''}
                    )
                  </p>
                )}
              </div>
              <button
                type="button"
                disabled={loading}
                onClick={() => loadOrders(operatorToken)}
                className="inline-flex items-center gap-1.5 rounded-xl border border-stone-200 bg-white px-3.5 py-2 text-xs font-semibold text-stone-700 hover:bg-stone-50"
              >
                <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
                Refresh Orders
              </button>
            </div>

            {error && (
              <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-2.5 text-xs text-red-700">
                {error}
              </div>
            )}

            {loading && orders.length === 0 ? (
              <p className="py-12 text-center text-sm text-stone-500">Loading incoming orders...</p>
            ) : orders.length === 0 ? (
              <p className="rounded-2xl border border-stone-200 bg-white py-12 text-center text-sm text-stone-500">
                No incoming orders yet.
              </p>
            ) : (
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                {orders.map((order) => {
                  const action = NEXT_OPERATOR_ACTION[order.status]
                  const busy = updatingOrderId === order.id
                  const isDelivered = order.status === 'DELIVERED'

                  return (
                    <div
                      key={order.id}
                      className="flex flex-col justify-between rounded-2xl border border-stone-200 bg-white p-5 text-xs shadow-sm"
                    >
                      <div>
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-mono text-sm font-bold text-stone-900">
                            {order.id}
                          </span>
                          <span
                            className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                              order.status === 'CANCELLED'
                                ? 'bg-red-100 text-red-700'
                                : isDelivered
                                  ? 'bg-emerald-100 text-emerald-700'
                                  : 'bg-orange-100 text-orange-800'
                            }`}
                          >
                            {getStageLabel(order.status)}
                          </span>
                        </div>

                        <div className="mt-2 space-y-0.5 text-stone-600">
                          <p>
                            <span className="font-semibold text-stone-800">Restaurant:</span>{' '}
                            {order.restaurant_name || order.restaurant_id}
                          </p>
                          <p>
                            <span className="font-semibold text-stone-800">Customer:</span>{' '}
                            {order.customer_name || `User #${order.user_id}`}
                            {order.customer_email ? ` (${order.customer_email})` : ''}
                          </p>
                          <p>
                            <span className="font-semibold text-stone-800">Total:</span>{' '}
                            <span className="font-bold text-stone-900">₹{order.total_amount}</span>
                          </p>
                        </div>

                        <ul className="mt-2.5 space-y-0.5 rounded-xl bg-stone-50 p-2.5 text-stone-700">
                          {order.items.map((it) => (
                            <li key={it.id}>
                              {it.quantity}× {it.dish_name} (₹{it.line_total})
                            </li>
                          ))}
                        </ul>

                        <div className="mt-3">
                          <OrderTimeline status={order.status} />
                        </div>
                      </div>

                      <div className="mt-4 border-t border-stone-100 pt-3">
                        {action ? (
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => handleAdvance(order)}
                            className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-emerald-700 px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-emerald-800 disabled:cursor-not-allowed disabled:opacity-50"
                          >
                            {busy && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                            {busy ? 'Updating...' : action.label}
                          </button>
                        ) : isDelivered ? (
                          <div className="flex items-center justify-center gap-1.5 rounded-xl bg-emerald-50 py-2 font-semibold text-emerald-800">
                            <CheckCircle2 className="h-4 w-4" />
                            Order Delivered
                          </div>
                        ) : (
                          <div className="rounded-xl bg-red-50 py-2 text-center font-semibold text-red-700">
                            Order Cancelled
                          </div>
                        )}
                      </div>
                    </div>
                  )
                })}
              </div>
            )}
          </div>
        )}
      </main>
    </div>
  )
}
