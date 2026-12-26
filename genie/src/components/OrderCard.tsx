import {
  AlertTriangle,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  Loader2,
  XCircle,
} from 'lucide-react'
import { useState } from 'react'
import type { Order } from '../types'
import { getStageLabel, OrderTimeline } from './OrderTimeline'

interface OrderCardProps {
  order: Order
  busy: boolean
  onCancel: (orderId: string) => Promise<unknown> | void
}

export function OrderCard({ order, busy, onCancel }: OrderCardProps) {
  const [historyOpen, setHistoryOpen] = useState(false)
  const [confirmOpen, setConfirmOpen] = useState(false)

  const isDelivered = order.status === 'DELIVERED'
  const isCancelled = order.status === 'CANCELLED'
  const fallbackEligible = order.status === 'PLACED' || order.status === 'CONFIRMED'
  const canCancel = (order.can_cancel ?? fallbackEligible) && !isDelivered && !isCancelled

  const handleConfirmCancel = async () => {
    if (busy || !canCancel) return
    await onCancel(order.id)
    setConfirmOpen(false)
  }

  return (
    <article className="rounded-2xl border border-stone-200 bg-white p-4 text-xs shadow-sm transition hover:border-stone-300">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="font-mono text-xs font-bold text-stone-900">{order.id}</span>
        <span
          className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold tracking-wide ${
            isCancelled
              ? 'bg-red-100 text-red-700'
              : isDelivered
                ? 'bg-emerald-100 text-emerald-800'
                : 'bg-orange-100 text-orange-800'
          }`}
        >
          {getStageLabel(order.status)}
        </span>
      </div>

      <div className="mt-2.5 flex items-baseline justify-between gap-2">
        <h4 className="text-sm font-bold text-stone-900">
          {order.restaurant_name || order.restaurant_id}
        </h4>
        <span className="text-sm font-extrabold text-stone-900">₹{order.total_amount}</span>
      </div>

      <p className="mt-0.5 text-[11px] text-stone-500">
        Placed {new Date(order.created_at).toLocaleString()}
      </p>

      <ul className="mt-2.5 space-y-1 rounded-xl bg-stone-50 px-3 py-2 text-stone-700">
        {order.items.map((it) => (
          <li key={it.id} className="flex justify-between gap-2">
            <span className="truncate">
              {it.quantity}× {it.dish_name}
            </span>
            <span className="shrink-0 font-medium">₹{it.line_total}</span>
          </li>
        ))}
      </ul>

      <div className="mt-3 rounded-xl border border-stone-100 bg-stone-50/70 p-3">
        <OrderTimeline status={order.status} statusHistory={order.status_history} />
      </div>

      {order.status_history.length > 0 && (
        <div className="mt-3 border-t border-stone-100 pt-2.5">
          <button
            type="button"
            onClick={() => setHistoryOpen((prev) => !prev)}
            aria-expanded={historyOpen}
            className="flex w-full items-center justify-between text-[11px] font-semibold text-stone-600 hover:text-stone-900"
          >
            <span>Event History ({order.status_history.length})</span>
            {historyOpen ? (
              <ChevronUp className="h-3.5 w-3.5" />
            ) : (
              <ChevronDown className="h-3.5 w-3.5" />
            )}
          </button>

          {historyOpen && (
            <div className="mt-2 space-y-1.5 text-[11px] text-stone-500">
              {order.status_history.map((h) => (
                <div key={h.id} className="flex items-start gap-1.5">
                  <Clock className="mt-0.5 h-3 w-3 shrink-0 text-stone-400" />
                  <div className="min-w-0 flex-1">
                    <span className="font-semibold text-stone-700">
                      {getStageLabel(h.status)}
                    </span>
                    <span className="ml-1.5 text-stone-400">
                      {new Date(h.created_at).toLocaleString([], {
                        month: 'short',
                        day: 'numeric',
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </span>
                    {h.note && <p className="text-stone-500">{h.note}</p>}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {isDelivered && (
        <div className="mt-3 flex items-center gap-1.5 rounded-xl bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-800">
          <CheckCircle2 className="h-4 w-4" />
          Delivered (Simulated)
        </div>
      )}

      {canCancel && !confirmOpen && (
        <div className="mt-3 flex justify-end">
          <button
            type="button"
            disabled={busy}
            onClick={() => setConfirmOpen(true)}
            className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-red-200 bg-red-50 px-3 py-2 font-semibold text-red-700 transition hover:bg-red-100 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <XCircle className="h-3.5 w-3.5" />
            Cancel Order
          </button>
        </div>
      )}

      {canCancel && confirmOpen && (
        <div
          role="alertdialog"
          aria-label="Confirm order cancellation"
          className="mt-3 rounded-xl border border-red-200 bg-red-50/90 p-3 text-xs"
        >
          <div className="flex items-start gap-2 text-red-900">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-red-600" />
            <div>
              <p className="font-bold">Cancel this order?</p>
              <p className="mt-0.5 text-[11px] text-red-800">
                This action is irreversible. Once cancelled, {order.id} cannot be resumed.
              </p>
            </div>
          </div>
          <div className="mt-3 flex gap-2">
            <button
              type="button"
              disabled={busy}
              onClick={() => setConfirmOpen(false)}
              className="flex-1 rounded-lg border border-stone-200 bg-white px-3 py-1.5 font-semibold text-stone-700 hover:bg-stone-50 disabled:opacity-50"
            >
              Keep Order
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={handleConfirmCancel}
              className="inline-flex flex-1 items-center justify-center gap-1 rounded-lg bg-red-600 px-3 py-1.5 font-semibold text-white hover:bg-red-700 disabled:opacity-50"
            >
              {busy && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
              {busy ? 'Cancelling...' : 'Confirm Cancellation'}
            </button>
          </div>
        </div>
      )}
    </article>
  )
}
