import { Minus, Plus, Trash2 } from 'lucide-react'
import type { CartItem } from '../types'
import { FALLBACK_FOOD_IMAGE, getDishImage } from '../utils/foodImages'

interface CartItemRowProps {
  item: CartItem
  cuisine?: string | null
  busy: boolean
  onUpdateQty: (dishId: string, qty: number) => void
  onRemove: (dishId: string) => void
}

export function CartItemRow({
  item,
  cuisine,
  busy,
  onUpdateQty,
  onRemove,
}: CartItemRowProps) {
  return (
    <li className="flex items-center gap-3 py-3">
      <img
        src={getDishImage(item.dish_id, item.dish_name, cuisine)}
        alt={item.dish_name}
        loading="lazy"
        onError={(e) => {
          e.currentTarget.src = FALLBACK_FOOD_IMAGE
        }}
        className="h-14 w-14 shrink-0 rounded-xl object-cover"
      />
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-semibold text-stone-900">{item.dish_name}</p>
        <p className="text-xs text-stone-500">
          ₹{item.unit_price} × {item.quantity} ={' '}
          <span className="font-semibold text-stone-800">₹{item.line_total}</span>
        </p>
      </div>

      <div className="flex items-center gap-1">
        <button
          type="button"
          disabled={busy}
          onClick={() => onUpdateQty(item.dish_id, item.quantity - 1)}
          aria-label="Decrease quantity"
          className="rounded-lg border border-stone-200 p-1 text-stone-600 hover:bg-stone-100"
        >
          <Minus className="h-3.5 w-3.5" />
        </button>
        <span className="w-6 text-center text-xs font-bold">{item.quantity}</span>
        <button
          type="button"
          disabled={busy}
          onClick={() => onUpdateQty(item.dish_id, item.quantity + 1)}
          aria-label="Increase quantity"
          className="rounded-lg border border-stone-200 p-1 text-stone-600 hover:bg-stone-100"
        >
          <Plus className="h-3.5 w-3.5" />
        </button>
        <button
          type="button"
          disabled={busy}
          onClick={() => onRemove(item.dish_id)}
          aria-label="Remove item"
          className="ml-1 rounded-lg p-1 text-stone-400 hover:text-red-600"
        >
          <Trash2 className="h-4 w-4" />
        </button>
      </div>
    </li>
  )
}
