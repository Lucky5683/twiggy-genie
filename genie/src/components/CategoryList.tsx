import { getRestaurantImage } from '../utils/foodImages'

interface CategoryListProps {
  cuisines: string[]
  selectedCuisine: string
  onSelectCuisine: (cuisine: string) => void
}

export function CategoryList({
  cuisines,
  selectedCuisine,
  onSelectCuisine,
}: CategoryListProps) {
  if (cuisines.length === 0) return null

  return (
    <section aria-label="Food categories" className="py-2">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-bold text-stone-900">What&apos;s on your mind?</h2>
        {selectedCuisine && (
          <button
            type="button"
            onClick={() => onSelectCuisine('')}
            className="text-xs font-semibold text-orange-600 hover:text-orange-700"
          >
            Show all cuisines
          </button>
        )}
      </div>

      <div className="mt-3 flex gap-3 overflow-x-auto pb-2">
        <button
          type="button"
          onClick={() => onSelectCuisine('')}
          className={`flex shrink-0 items-center gap-2 rounded-2xl border px-4 py-2.5 text-sm font-semibold transition ${
            selectedCuisine === ''
              ? 'border-orange-600 bg-orange-600 text-white shadow-sm'
              : 'border-stone-200 bg-white text-stone-700 hover:border-orange-300'
          }`}
        >
          All Cuisines
        </button>
        {cuisines.map((c) => {
          const active = selectedCuisine === c
          return (
            <button
              key={c}
              type="button"
              onClick={() => onSelectCuisine(active ? '' : c)}
              className={`flex shrink-0 items-center gap-2.5 rounded-2xl border pr-4 pl-2 py-1.5 text-sm font-semibold transition ${
                active
                  ? 'border-orange-600 bg-orange-50 text-orange-700 ring-1 ring-orange-500'
                  : 'border-stone-200 bg-white text-stone-800 hover:border-orange-300'
              }`}
            >
              <img
                src={getRestaurantImage(c, c)}
                alt={c}
                className="h-8 w-8 rounded-xl object-cover"
              />
              <span>{c}</span>
            </button>
          )
        })}
      </div>
    </section>
  )
}
