import { Clock, Star } from 'lucide-react'
import type { Restaurant } from '../types'
import { getCategoryFallbackImage, getRestaurantImage } from '../utils/foodImages'

interface RestaurantCardProps {
  restaurant: Restaurant
  onSelect: (restaurant: Restaurant) => void
}

export function RestaurantCard({ restaurant, onSelect }: RestaurantCardProps) {
  const priceSymbols = '₹'.repeat(Math.max(1, Math.min(4, restaurant.price_band)))

  return (
    <button
      type="button"
      onClick={() => onSelect(restaurant)}
      className="group flex flex-col overflow-hidden rounded-2xl border border-stone-200/90 bg-white text-left shadow-sm transition hover:-translate-y-0.5 hover:border-orange-300 hover:shadow-md"
    >
      <div className="relative h-40 w-full overflow-hidden bg-stone-100">
        <img
          src={getRestaurantImage(restaurant.id, restaurant.cuisine)}
          alt={`${restaurant.name} — ${restaurant.cuisine}`}
          loading="lazy"
          onError={(e) => {
            e.currentTarget.src = getCategoryFallbackImage(restaurant.cuisine)
          }}
          className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
        />
        <span
          className={`absolute top-3 left-3 rounded-full px-2.5 py-0.5 text-[11px] font-semibold shadow-sm ${
            restaurant.is_open
              ? 'bg-emerald-700 text-white'
              : 'bg-stone-800/85 text-stone-100'
          }`}
        >
          {restaurant.is_open ? 'Open' : 'Closed'}
        </span>
        <span className="absolute top-3 right-3 inline-flex items-center gap-1 rounded-full bg-white/95 px-2 py-0.5 text-xs font-bold text-stone-900 shadow-sm">
          <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
          {restaurant.rating.toFixed(1)}
        </span>
      </div>

      <div className="flex flex-1 flex-col justify-between p-4">
        <div>
          <div className="flex items-start justify-between gap-2">
            <h3 className="line-clamp-1 text-base font-bold text-stone-900">{restaurant.name}</h3>
            <span className="shrink-0 text-xs font-semibold text-stone-500">{priceSymbols}</span>
          </div>
          <p className="mt-0.5 text-xs font-medium text-orange-700">{restaurant.cuisine}</p>
          <p className="mt-1 line-clamp-2 text-xs text-stone-500">{restaurant.description}</p>
        </div>

        <div className="mt-3 flex items-center justify-between border-t border-stone-100 pt-2.5 text-xs text-stone-600">
          <span className="inline-flex items-center gap-1">
            <Clock className="h-3.5 w-3.5 text-stone-400" />
            {restaurant.estimated_travel_minutes
              ? `~${restaurant.estimated_travel_minutes}m travel`
              : restaurant.open_hours}
          </span>
          <span className="font-semibold text-orange-600 group-hover:underline">View Menu →</span>
        </div>
      </div>
    </button>
  )
}
