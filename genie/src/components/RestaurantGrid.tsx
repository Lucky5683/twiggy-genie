import type { Restaurant } from '../types'
import { EmptyState } from './EmptyState'
import { RestaurantCard } from './RestaurantCard'

interface RestaurantGridProps {
  restaurants: Restaurant[]
  city: string
  onSelectRestaurant: (restaurant: Restaurant) => void
  onClearFilters: () => void
}

export function RestaurantGrid({
  restaurants,
  city,
  onSelectRestaurant,
  onClearFilters,
}: RestaurantGridProps) {
  return (
    <section aria-label="Restaurants">
      <div className="mb-4 flex items-center justify-between">
        <div>
          <h2 className="text-xl font-bold text-stone-900">Top Restaurants in {city}</h2>
          <p className="text-xs text-stone-500">Click any restaurant to browse its full menu</p>
        </div>
        <span className="text-xs font-medium text-stone-500">{restaurants.length} shown</span>
      </div>

      {restaurants.length === 0 ? (
        <EmptyState
          title="No matching restaurants found"
          description={`We couldn't find open restaurants in ${city} matching your current filters.`}
          actionLabel="Clear filters"
          onAction={onClearFilters}
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {restaurants.map((r) => (
            <RestaurantCard key={r.id} restaurant={r} onSelect={onSelectRestaurant} />
          ))}
        </div>
      )}
    </section>
  )
}
