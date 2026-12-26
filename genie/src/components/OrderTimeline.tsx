import { Check, Circle, Clock } from 'lucide-react'
import type { OrderStatusHistory } from '../types'

export const ORDER_STAGES: { key: string; label: string }[] = [
  { key: 'PLACED', label: 'Order Placed' },
  { key: 'CONFIRMED', label: 'Order Confirmed' },
  { key: 'PREPARING', label: 'Preparing Your Food' },
  { key: 'READY_FOR_PICKUP', label: 'Ready for Pickup' },
  { key: 'OUT_FOR_DELIVERY', label: 'Out for Delivery' },
  { key: 'DELIVERED', label: 'Delivered' },
]

export function getStageLabel(status: string): string {
  if (status === 'CANCELLED') return 'Order Cancelled'
  return ORDER_STAGES.find((s) => s.key === status)?.label || status.replace(/_/g, ' ')
}

interface OrderTimelineProps {
  status: string
  statusHistory?: OrderStatusHistory[]
}

export function OrderTimeline({ status, statusHistory = [] }: OrderTimelineProps) {
  if (status === 'CANCELLED') {
    const cancelEvent = statusHistory.find((h) => h.status === 'CANCELLED')
    return (
      <div className="flex items-center justify-between rounded-lg bg-red-50 px-3 py-2 text-xs font-semibold text-red-700">
        <span>Order Cancelled</span>
        {cancelEvent && (
          <span className="font-normal text-red-600">
            {new Date(cancelEvent.created_at).toLocaleTimeString([], {
              hour: '2-digit',
              minute: '2-digit',
            })}
          </span>
        )}
      </div>
    )
  }

  const currentIdx = ORDER_STAGES.findIndex((s) => s.key === status)
  const timestampByStage = new Map<string, string>()
  for (const h of statusHistory) {
    timestampByStage.set(h.status, h.created_at)
  }

  return (
    <ol className="space-y-2" aria-label="Order progress timeline">
      {ORDER_STAGES.map((stage, idx) => {
        const isCompleted =
          currentIdx > idx || (status === 'DELIVERED' && idx === ORDER_STAGES.length - 1)
        const isCurrent = status !== 'DELIVERED' && currentIdx === idx
        const actualTimestamp =
          isCompleted || isCurrent ? timestampByStage.get(stage.key) : undefined

        return (
          <li key={stage.key} className="flex items-center gap-2.5 text-xs">
            <span
              className={`flex h-4 w-4 shrink-0 items-center justify-center rounded-full ${
                isCompleted
                  ? 'bg-emerald-600 text-white'
                  : isCurrent
                    ? 'bg-orange-600 text-white'
                    : 'bg-stone-200 text-stone-400'
              }`}
            >
              {isCompleted ? (
                <Check className="h-2.5 w-2.5" />
              ) : isCurrent ? (
                <Clock className="h-2.5 w-2.5" />
              ) : (
                <Circle className="h-2 w-2" />
              )}
            </span>

            <span
              className={
                isCompleted
                  ? 'font-medium text-emerald-800'
                  : isCurrent
                    ? 'font-bold text-orange-700'
                    : 'text-stone-400'
              }
            >
              {stage.label}
            </span>

            <span className="ml-auto flex items-center gap-1.5">
              {actualTimestamp && (
                <span className="text-[10px] text-stone-500">
                  {new Date(actualTimestamp).toLocaleTimeString([], {
                    hour: '2-digit',
                    minute: '2-digit',
                  })}
                </span>
              )}
              {isCurrent && (
                <span className="rounded bg-orange-50 px-1.5 py-0.5 text-[10px] font-semibold text-orange-700">
                  Current
                </span>
              )}
              {isCompleted && (
                <span className="text-[10px] font-medium text-emerald-700">Done</span>
              )}
            </span>
          </li>
        )
      })}
    </ol>
  )
}
