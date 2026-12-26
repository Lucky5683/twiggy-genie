import { RotateCcw, ShieldAlert, SlidersHorizontal } from 'lucide-react'
import type { CatalogFilters } from '../hooks/useCatalog'

interface FilterPanelProps {
  filters: CatalogFilters
  onChange: (updater: (prev: CatalogFilters) => CatalogFilters) => void
  onClear: () => void
}

const ALLERGENS = ['peanut', 'dairy', 'gluten', 'soy', 'shellfish', 'egg', 'tree_nut']

export function FilterPanel({ filters, onChange, onClear }: FilterPanelProps) {
  const hasActiveFilters = Boolean(
    filters.cuisine ||
      filters.query ||
      filters.diet ||
      filters.allergens.length > 0 ||
      filters.maxPrice ||
      filters.minSpice ||
      filters.maxEta ||
      !filters.onlyOpen,
  )

  const toggleAllergen = (a: string) => {
    onChange((prev) => ({
      ...prev,
      allergens: prev.allergens.includes(a)
        ? prev.allergens.filter((x) => x !== a)
        : [...prev.allergens, a],
    }))
  }

  return (
    <section
      aria-label="Food filters"
      className="rounded-2xl border border-stone-200 bg-white p-4 shadow-sm"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2 text-sm font-semibold text-stone-900">
          <SlidersHorizontal className="h-4 w-4 text-orange-600" />
          <span>Filters</span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Diet */}
          <select
            aria-label="Dietary filter"
            value={filters.diet}
            onChange={(e) => onChange((prev) => ({ ...prev, diet: e.target.value }))}
            className="rounded-xl border border-stone-200 bg-stone-50 px-3 py-1.5 text-xs font-medium text-stone-800 outline-none focus:border-orange-500"
          >
            <option value="">All Diets</option>
            <option value="veg">Pure Veg</option>
            <option value="jain">Jain Friendly</option>
            <option value="egg">Eggetarian</option>
            <option value="nonveg">Non-Veg</option>
          </select>

          {/* Price */}
          <select
            aria-label="Budget filter"
            value={filters.maxPrice ?? ''}
            onChange={(e) =>
              onChange((prev) => ({
                ...prev,
                maxPrice: e.target.value ? Number(e.target.value) : undefined,
              }))
            }
            className="rounded-xl border border-stone-200 bg-stone-50 px-3 py-1.5 text-xs font-medium text-stone-800 outline-none focus:border-orange-500"
          >
            <option value="">Any Price</option>
            <option value="200">Under ₹200</option>
            <option value="300">Under ₹300</option>
            <option value="450">Under ₹450</option>
          </select>

          {/* Spice */}
          <select
            aria-label="Spice level filter"
            value={filters.minSpice ?? ''}
            onChange={(e) =>
              onChange((prev) => ({
                ...prev,
                minSpice: e.target.value ? Number(e.target.value) : undefined,
              }))
            }
            className="rounded-xl border border-stone-200 bg-stone-50 px-3 py-1.5 text-xs font-medium text-stone-800 outline-none focus:border-orange-500"
          >
            <option value="">Any Spice</option>
            <option value="3">Spicy (3+)</option>
            <option value="4">Extra Spicy (4+)</option>
          </select>

          {/* ETA */}
          <select
            aria-label="Delivery time filter"
            value={filters.maxEta ?? ''}
            onChange={(e) =>
              onChange((prev) => ({
                ...prev,
                maxEta: e.target.value ? Number(e.target.value) : undefined,
              }))
            }
            className="rounded-xl border border-stone-200 bg-stone-50 px-3 py-1.5 text-xs font-medium text-stone-800 outline-none focus:border-orange-500"
          >
            <option value="">Any Delivery Time</option>
            <option value="30">Within 30 mins</option>
            <option value="45">Within 45 mins</option>
          </select>

          <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-stone-200 bg-stone-50 px-3 py-1.5 text-xs font-medium text-stone-700">
            <input
              type="checkbox"
              checked={filters.onlyOpen}
              onChange={(e) => onChange((prev) => ({ ...prev, onlyOpen: e.target.checked }))}
              className="accent-orange-600"
            />
            Open now
          </label>

          {hasActiveFilters && (
            <button
              type="button"
              onClick={onClear}
              className="inline-flex items-center gap-1 rounded-xl px-2.5 py-1.5 text-xs font-semibold text-orange-600 hover:bg-orange-50"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Clear all
            </button>
          )}
        </div>
      </div>

      {/* Allergen exclusion chips */}
      <div className="mt-3 flex flex-wrap items-center gap-1.5 border-t border-stone-100 pt-3">
        <span className="inline-flex items-center gap-1 text-xs font-medium text-stone-500 mr-1">
          <ShieldAlert className="h-3.5 w-3.5 text-amber-600" />
          Exclude allergens:
        </span>
        {ALLERGENS.map((a) => {
          const active = filters.allergens.includes(a)
          return (
            <button
              key={a}
              type="button"
              onClick={() => toggleAllergen(a)}
              className={`rounded-full border px-2.5 py-0.5 text-xs font-medium capitalize transition ${
                active
                  ? 'border-red-600 bg-red-600 text-white'
                  : 'border-stone-200 bg-stone-50 text-stone-600 hover:border-stone-300'
              }`}
            >
              No {a.replace('_', ' ')}
            </button>
          )
        })}
      </div>
    </section>
  )
}
