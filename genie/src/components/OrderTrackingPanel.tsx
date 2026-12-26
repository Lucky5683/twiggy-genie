import { Clock, FastForward, PackageCheck, XCircle } from 'lucide-react'
import type { Order } from '../types'

interface OrderTrackingPanelProps {
  orders: Order[]
  busy: boolean
  onAdvance: (orderId: string) => void
  onCancel: (orderId: string) => void
}

const STEPS = [
  'PLACED',
  'CONFIRMED',
  'PREPARING',
  'READY_FOR_PICKUP',
  'OUT_FOR_DELIVERY',
  'DELIVERED',
]

export function OrderTrackingPanel({
  orders,
  busy,
  onAdvance,
  onCancel,
}: OrderTrackingPanelProps) {
  return (
    <section className="rounded-2xl border border-stone-200 bg-white p-5 shadow-sm">
      <div className="flex items-center gap-2 border-b border-stone-100 pb-3">
        <PackageCheck className="h-4 w-4 text-brand-600" />
        <h2 className="text-sm font-semibold text-stone-900">Order Tracking</h2>
      </div>

      {orders.length === 0 ? (
        <p className="py-6 text-center text-xs text-stone-500">No orders placed yet.</p>
      ) : (
        <div className="mt-3 space-y-4">
          {orders.slice(0, 3).map((order) => {
            const stepIdx = STEPS.indexOf(order.status)
            const isTerminal = order.status === 'DELIVERED' || order.status === 'CANCELLED'
            const canCancel = ['PLACED', 'CONFIRMED', 'PREPARING'].includes(order.status)

            return (
              <div key={order.id} className="rounded-xl border border-stone-200 p-3.5 text-xs">
                <div className="flex items-center justify-between">
                  <span className="font-mono font-semibold text-stone-900">{order.id}</span>
                  <span
                    className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                      order.status === 'CANCELLED'
                        ? 'bg-red-100 text-red-700'
                        : order.status === 'DELIVERED'
                          ? 'bg-emerald-100 text-emerald-700'
                          : 'bg-amber-100 text-amber-800'
                    }`}
                  >
                    {order.status}
                  </span>
                </div>

                <p className="mt-1 text-stone-600">
                  {order.restaurant_name || order.restaurant_id} • ₹{order.total_amount}
                </p>

                {order.status !== 'CANCELLED' && (
                  <div className="mt-2.5 grid grid-cols-6 gap-1">
                    {STEPS.map((s, idx) => (
                      <div
                        key={s}
                        title={s}
                        className={`h-1.5 rounded-full ${
                          idx <= stepIdx ? 'bg-brand-600' : 'bg-stone-200'
                        }`}
                      />
                    ))}
                  </div>
                )}

                <div className="mt-2.5 space-y-1 text-[11px] text-stone-500">
                  {order.status_history.slice(-3).map((h) => (
                    <div key={h.id} className="flex items-center gap-1.5">
                      <Clock className="h-3 w-3 text-stone-400" />
                      <span className="font-medium text-stone-700">{h.status}</span>
                      {h.note && <span className="truncate">— {h.note}</span>}
                    </div>
                  ))}
                </div>

                {!isTerminal && (
                  <div className="mt-3 flex gap-2">
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => onAdvance(order.id)}
                      className="inline-flex flex-1 items-center justify-center gap-1 rounded-lg border border-stone-200 bg-stone-50 px-2.5 py-1.5 font-medium text-stone-700 hover:bg-stone-100"
                    >
                      <FastForward className="h-3 w-3" />
                      Simulate Next
                    </button>
                    {canCancel && (
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => onCancel(order.id)}
                        className="inline-flex items-center justify-center gap-1 rounded-lg border border-red-200 bg-red-50 px-2.5 py-1.5 font-medium text-red-700 hover:bg-red-100"
                      >
                        <XCircle className="h-3 w-3" />
                        Cancel
                      </button>
                    )}
                  </div>
                )}
              </div>
            )
          })}
        </div>
      )}
    </section>
  )
}
