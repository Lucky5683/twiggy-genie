import { Loader2 } from 'lucide-react'
import type { Dish } from '../types'
import { DishCard } from './DishCard'
import { EmptyState } from './EmptyState'

interface DishGridProps {
  dishes: Dish[]
  hasMore: boolean
  loadingMore: boolean
  addingDishId: string | null
  onLoadMore: () => void
  onAddToCart: (dish: Dish) => void
  onClearFilters: () => void
}

export function DishGrid({
  dishes,
  hasMore,
  loadingMore,
  addingDishId,
  onLoadMore,
  onAddToCart,
  onClearFilters,
}: DishGridProps) {
  return (
    <section id="dishes-section" aria-label="Popular Dishes">
      <div className="mb-4 flex items-center justify-between">
        <div>
          <h2 className="text-xl font-bold text-stone-900">Dishes Ready to Order</h2>
          <p className="text-xs text-stone-500">
            Real dishes from our catalog, filtered by your dietary and allergen settings
          </p>
        </div>
        <span className="text-xs font-medium text-stone-500">{dishes.length} loaded</span>
      </div>

      {dishes.length === 0 ? (
        <EmptyState
          title="No dishes match your filters"
          description="Try increasing your budget, relaxing delivery time, or clearing a filter."
          actionLabel="Clear all filters"
          onAction={onClearFilters}
        />
      ) : (
        <>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {dishes.map((d) => (
              <DishCard
                key={d.id}
                dish={d}
                adding={addingDishId === d.id}
                onAddToCart={onAddToCart}
              />
            ))}
          </div>

          {hasMore && (
            <div className="mt-6 flex justify-center">
              <button
                type="button"
                disabled={loadingMore}
                onClick={onLoadMore}
                className="inline-flex items-center gap-2 rounded-xl border border-stone-200 bg-white px-6 py-2.5 text-sm font-semibold text-stone-800 shadow-sm transition hover:border-orange-400 hover:text-orange-700 disabled:opacity-50"
              >
                {loadingMore && <Loader2 className="h-4 w-4 animate-spin" />}
                {loadingMore ? 'Loading more dishes...' : 'Load More Dishes'}
              </button>
            </div>
          )}
        </>
      )}
    </section>
  )
}
