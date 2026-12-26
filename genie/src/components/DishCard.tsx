import { Flame, Plus, ShieldCheck, Star } from 'lucide-react'
import type { Dish } from '../types'
import { getCategoryFallbackImage, getDishImage } from '../utils/foodImages'

interface DishCardProps {
  dish: Dish
  adding?: boolean
  onAddToCart: (dish: Dish) => void
}

function VegMarker({ vegType }: { vegType: Dish['veg_type'] }) {
  const color =
    vegType === 'veg'
      ? 'border-emerald-700 text-emerald-700'
      : vegType === 'egg'
        ? 'border-amber-600 text-amber-600'
        : 'border-red-600 text-red-600'
  const dot =
    vegType === 'veg' ? 'bg-emerald-700' : vegType === 'egg' ? 'bg-amber-600' : 'bg-red-600'

  return (
    <span
      title={vegType === 'veg' ? 'Vegetarian' : vegType === 'egg' ? 'Contains Egg' : 'Non-Vegetarian'}
      className={`inline-flex h-4 w-4 shrink-0 items-center justify-center rounded-sm border ${color}`}
    >
      <span className={`h-2 w-2 rounded-full ${dot}`} />
    </span>
  )
}

export function DishCard({ dish, adding = false, onAddToCart }: DishCardProps) {
  const closed = dish.restaurant_is_open === false

  return (
    <article className="flex flex-col overflow-hidden rounded-2xl border border-stone-200/90 bg-white shadow-sm transition hover:border-orange-300 hover:shadow-md">
      <div className="relative h-40 w-full overflow-hidden bg-stone-100">
        <img
          src={getDishImage(dish.id, dish.name, dish.restaurant_cuisine)}
          alt={dish.name}
          loading="lazy"
          onError={(e) => {
            e.currentTarget.src = getCategoryFallbackImage(dish.restaurant_cuisine || dish.name)
          }}
          className="h-full w-full object-cover"
        />
        <span className="absolute top-3 right-3 inline-flex items-center gap-1 rounded-full bg-white/95 px-2 py-0.5 text-xs font-bold text-stone-900 shadow-sm">
          <Star className="h-3 w-3 fill-amber-400 text-amber-400" />
          {dish.rating.toFixed(1)}
        </span>
        {dish.jain_friendly && (
          <span className="absolute top-3 left-3 rounded-full bg-emerald-700 px-2.5 py-0.5 text-[11px] font-semibold text-white">
            Jain
          </span>
        )}
      </div>

      <div className="flex flex-1 flex-col justify-between p-4">
        <div>
          <div className="flex items-start gap-2">
            <VegMarker vegType={dish.veg_type} />
            <h3 className="line-clamp-1 text-sm font-bold text-stone-900">{dish.name}</h3>
          </div>

          {dish.restaurant_name && (
            <p className="mt-1 truncate text-xs text-stone-500">
              {dish.restaurant_name}
              {dish.estimated_eta_minutes ? ` • ~${dish.estimated_eta_minutes}m` : ''}
            </p>
          )}

          <div className="mt-2 flex flex-wrap items-center gap-1.5 text-[11px]">
            {dish.spice_level > 0 && (
              <span className="inline-flex items-center gap-0.5 rounded-md bg-orange-50 px-1.5 py-0.5 font-medium text-orange-700">
                <Flame className="h-3 w-3" />
                Spice {dish.spice_level}/5
              </span>
            )}
            {dish.allergens === null ? (
              <span className="rounded-md bg-amber-50 px-1.5 py-0.5 font-medium text-amber-700">
                Allergens unknown
              </span>
            ) : dish.allergens.length > 0 ? (
              <span className="rounded-md bg-stone-100 px-1.5 py-0.5 font-medium text-stone-600">
                Contains: {dish.allergens.join(', ')}
              </span>
            ) : (
              <span className="inline-flex items-center gap-0.5 rounded-md bg-emerald-50 px-1.5 py-0.5 font-medium text-emerald-700">
                <ShieldCheck className="h-3 w-3" />
                No listed allergens
              </span>
            )}
          </div>
        </div>

        <div className="mt-4 flex items-center justify-between border-t border-stone-100 pt-3">
          <span className="text-base font-extrabold text-stone-900">₹{dish.price}</span>
          <button
            type="button"
            disabled={adding || closed}
            onClick={() => onAddToCart(dish)}
            className="inline-flex items-center gap-1 rounded-xl bg-orange-600 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-orange-700 disabled:cursor-not-allowed disabled:bg-stone-300"
          >
            <Plus className="h-3.5 w-3.5" />
            {closed ? 'Closed' : 'Add'}
          </button>
        </div>
      </div>
    </article>
  )
}
