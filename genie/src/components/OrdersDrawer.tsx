import { Info, PackageCheck, RefreshCw, X } from 'lucide-react'
import type { Order } from '../types'
import { OrderCard } from './OrderCard'

interface OrdersDrawerProps {
  open: boolean
  orders: Order[]
  loading: boolean
  updatingOrderId: string | null
  error: string | null
  onClose: () => void
  onRefresh: () => void
  onCancel: (orderId: string) => Promise<unknown> | void
}

const ACTIVE_STATUSES = new Set([
  'PLACED',
  'CONFIRMED',
  'PREPARING',
  'READY_FOR_PICKUP',
  'OUT_FOR_DELIVERY',
])

function sortByRecent(list: Order[]): Order[] {
  return [...list].sort(
    (a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime(),
  )
}

export function OrdersDrawer({
  open,
  orders,
  loading,
  updatingOrderId,
  error,
  onClose,
  onRefresh,
  onCancel,
}: OrdersDrawerProps) {
  if (!open) return null

  const activeOrders = sortByRecent(orders.filter((o) => ACTIVE_STATUSES.has(o.status)))
  const completedOrders = sortByRecent(orders.filter((o) => o.status === 'DELIVERED'))
  const cancelledOrders = sortByRecent(orders.filter((o) => o.status === 'CANCELLED'))

  const sections = [
    {
      key: 'active',
      title: 'Active Orders',
      items: activeOrders,
      emptyText: 'No active orders right now.',
    },
    {
      key: 'completed',
      title: 'Completed Orders',
      items: completedOrders,
      emptyText: 'No completed orders yet.',
    },
    {
      key: 'cancelled',
      title: 'Cancelled Orders',
      items: cancelledOrders,
      emptyText: 'No cancelled orders.',
    },
  ]

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Order History and Tracking"
      className="fixed inset-0 z-50 flex justify-end bg-stone-900/35"
    >
      <div className="flex h-full w-full max-w-lg flex-col bg-[#FAF8F5] shadow-2xl">
        <div className="flex items-center justify-between border-b border-stone-200 bg-white px-5 py-4">
          <div className="flex items-center gap-2">
            <PackageCheck className="h-5 w-5 text-orange-600" />
            <h2 className="text-base font-bold text-stone-900">Your Orders</h2>
          </div>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              disabled={loading}
              onClick={onRefresh}
              aria-label="Refresh Orders"
              className="inline-flex items-center gap-1 rounded-lg border border-stone-200 px-2.5 py-1 text-xs font-semibold text-stone-700 hover:bg-stone-50 disabled:opacity-50"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
              Refresh
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close Orders"
              className="rounded-lg p-1.5 text-stone-500 hover:bg-stone-100 hover:text-stone-900"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        <div className="flex-1 space-y-5 overflow-y-auto p-4 sm:p-5">
          <div className="flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-900">
            <Info className="mt-0.5 h-4 w-4 shrink-0" />
            <span>
              Delivery progression is a simulated demonstration updated by the restaurant operator
              console, not a live restaurant integration.
            </span>
          </div>

          {error && (
            <div className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
              {error}
            </div>
          )}

          {loading && orders.length === 0 ? (
            <p className="py-10 text-center text-xs text-stone-500">Loading your orders...</p>
          ) : (
            sections.map((section) => (
              <section key={section.key} aria-label={section.title} className="space-y-2.5">
                <div className="flex items-center justify-between">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-stone-600">
                    {section.title}
                  </h3>
                  <span className="rounded-full bg-stone-200 px-2 py-0.5 text-[10px] font-bold text-stone-700">
                    {section.items.length}
                  </span>
                </div>

                {section.items.length === 0 ? (
                  <p className="rounded-xl border border-dashed border-stone-200 bg-white/70 px-3 py-4 text-center text-xs text-stone-400">
                    {section.emptyText}
                  </p>
                ) : (
                  <div className="space-y-3">
                    {section.items.map((order) => (
                      <OrderCard
                        key={order.id}
                        order={order}
                        busy={updatingOrderId === order.id}
                        onCancel={onCancel}
                      />
                    ))}
                  </div>
                )}
              </section>
            ))
          )}
        </div>
      </div>
    </div>
  )
}
