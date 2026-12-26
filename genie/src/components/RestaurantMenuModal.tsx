import { Clock, Loader2, Star, X } from 'lucide-react'
import type { Dish, Restaurant } from '../types'
import { DishCard } from './DishCard'

interface RestaurantMenuModalProps {
  restaurant: Restaurant | null
  menu: Dish[]
  loading: boolean
  addingDishId: string | null
  onClose: () => void
  onAddToCart: (dish: Dish) => void
}

export function RestaurantMenuModal({
  restaurant,
  menu,
  loading,
  addingDishId,
  onClose,
  onAddToCart,
}: RestaurantMenuModalProps) {
  if (!restaurant) return null

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`${restaurant.name} menu`}
      className="fixed inset-0 z-50 flex items-center justify-center bg-stone-900/50 p-4"
    >
      <div className="flex max-h-[90vh] w-full max-w-5xl flex-col overflow-hidden rounded-2xl bg-[#FAF8F5] shadow-xl">
        <div className="flex items-start justify-between border-b border-stone-200 bg-white px-6 py-4">
          <div>
            <div className="flex items-center gap-2.5">
              <h2 className="text-xl font-bold text-stone-900">{restaurant.name}</h2>
              <span
                className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                  restaurant.is_open
                    ? 'bg-emerald-100 text-emerald-800'
                    : 'bg-stone-200 text-stone-700'
                }`}
              >
                {restaurant.is_open ? 'Open' : 'Closed'}
              </span>
            </div>
            <p className="mt-1 text-xs text-stone-600">
              {restaurant.cuisine} • {restaurant.city} •{' '}
              <span className="inline-flex items-center gap-1 font-semibold text-stone-800">
                <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                {restaurant.rating.toFixed(1)}
              </span>{' '}
              •{' '}
              <span className="inline-flex items-center gap-1">
                <Clock className="h-3.5 w-3.5 text-stone-400" />
                {restaurant.open_hours}
              </span>
            </p>
            <p className="mt-1 text-xs text-stone-500">{restaurant.description}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close menu"
            className="rounded-lg p-1.5 text-stone-500 hover:bg-stone-100 hover:text-stone-900"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-6">
          {loading ? (
            <div className="flex items-center justify-center py-12 text-sm text-stone-500">
              <Loader2 className="mr-2 h-5 w-5 animate-spin text-orange-600" />
              Loading menu...
            </div>
          ) : menu.length === 0 ? (
            <p className="py-12 text-center text-sm text-stone-500">
              No dishes in this restaurant match your active dietary/allergen filters.
            </p>
          ) : (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {menu.map((dish) => (
                <DishCard
                  key={dish.id}
                  dish={dish}
                  adding={addingDishId === dish.id}
                  onAddToCart={onAddToCart}
                />
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
