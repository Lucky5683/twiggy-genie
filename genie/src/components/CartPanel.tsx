import { Minus, Plus, ShoppingBag, Trash2 } from 'lucide-react'
import type { Cart } from '../types'

interface CartPanelProps {
  cart: Cart | null
  busy: boolean
  onUpdateQty: (dishId: string, qty: number) => void
  onRemoveItem: (dishId: string) => void
  onClear: () => void
  onCheckout: () => void
}

export function CartPanel({
  cart,
  busy,
  onUpdateQty,
  onRemoveItem,
  onClear,
  onCheckout,
}: CartPanelProps) {
  const hasItems = Boolean(cart && cart.items.length > 0)

  return (
    <section className="rounded-2xl border border-stone-200 bg-white p-5 shadow-sm">
      <div className="flex items-center justify-between border-b border-stone-100 pb-3">
        <div className="flex items-center gap-2">
          <ShoppingBag className="h-4 w-4 text-brand-600" />
          <h2 className="text-sm font-semibold text-stone-900">Live Cart</h2>
          {hasItems && (
            <span className="rounded-full bg-brand-100 px-2 py-0.5 text-xs font-semibold text-brand-700">
              {cart!.item_count}
            </span>
          )}
        </div>
        {hasItems && (
          <button
            type="button"
            disabled={busy}
            onClick={onClear}
            className="text-xs font-medium text-stone-500 hover:text-red-600"
          >
            Clear
          </button>
        )}
      </div>

      {!hasItems ? (
        <p className="py-6 text-center text-xs text-stone-500">
          Your cart is empty. Ask Genie to recommend a dish!
        </p>
      ) : (
        <div className="mt-3 space-y-3">
          <div className="rounded-lg bg-stone-50 px-3 py-2 text-xs">
            <p className="font-semibold text-stone-900">{cart!.restaurant_name}</p>
            <p className="text-stone-500">
              {cart!.restaurant_city} • ETA ~{cart!.estimated_eta_minutes ?? 'N/A'} mins
            </p>
          </div>

          <ul className="divide-y divide-stone-100">
            {cart!.items.map((item) => (
              <li key={item.id} className="flex items-center justify-between gap-2 py-2.5">
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium text-stone-900">{item.dish_name}</p>
                  <p className="text-xs text-stone-500">
                    ₹{item.unit_price} × {item.quantity} = ₹{item.line_total}
                  </p>
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => onUpdateQty(item.dish_id, item.quantity - 1)}
                    aria-label="Decrease quantity"
                    className="rounded border border-stone-200 p-1 text-stone-600 hover:bg-stone-100"
                  >
                    <Minus className="h-3 w-3" />
                  </button>
                  <span className="w-5 text-center text-xs font-semibold">{item.quantity}</span>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => onUpdateQty(item.dish_id, item.quantity + 1)}
                    aria-label="Increase quantity"
                    className="rounded border border-stone-200 p-1 text-stone-600 hover:bg-stone-100"
                  >
                    <Plus className="h-3 w-3" />
                  </button>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => onRemoveItem(item.dish_id)}
                    aria-label="Remove item"
                    className="ml-1 rounded p-1 text-stone-400 hover:text-red-600"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </li>
            ))}
          </ul>

          <div className="space-y-1 border-t border-stone-100 pt-3 text-xs text-stone-600">
            <div className="flex justify-between">
              <span>Subtotal</span>
              <span>₹{cart!.subtotal}</span>
            </div>
            <div className="flex justify-between">
              <span>Delivery Fee</span>
              <span>₹{cart!.delivery_fee}</span>
            </div>
            <div className="flex justify-between pt-1 text-sm font-bold text-stone-900">
              <span>Total</span>
              <span>₹{cart!.total_amount}</span>
            </div>
          </div>

          <button
            type="button"
            disabled={busy}
            onClick={onCheckout}
            className="w-full rounded-xl bg-stone-900 px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-stone-800 disabled:opacity-50"
          >
            Review & Confirm Order
          </button>
        </div>
      )}
    </section>
  )
}
