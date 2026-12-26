import { MapPin, Sparkles } from 'lucide-react'
import { SearchBar } from './SearchBar'

interface HeroProps {
  city: string
  searchQuery: string
  onSearchChange: (q: string) => void
  onAskGenie: () => void
  onExploreClick: () => void
}

export function Hero({
  city,
  searchQuery,
  onSearchChange,
  onAskGenie,
  onExploreClick,
}: HeroProps) {
  return (
    <section className="border-b border-stone-200/80 bg-white">
      <div className="mx-auto grid max-w-7xl grid-cols-1 items-center gap-6 px-4 py-7 md:grid-cols-12 md:py-9">
        <div className="md:col-span-7 lg:col-span-8">
          <div className="inline-flex items-center gap-1.5 rounded-full bg-orange-50 px-3 py-1 text-xs font-semibold text-orange-700">
            <MapPin className="h-3.5 w-3.5" />
            Delivering in {city}
          </div>
          <h1 className="mt-3 text-3xl font-extrabold tracking-tight text-stone-900 sm:text-4xl">
            Good food, good mood.
          </h1>
          <p className="mt-2 max-w-xl text-sm text-stone-600 sm:text-base">
            Discover fresh local restaurants and dishes in {city}, filter by dietary or allergy needs,
            or let Genie build your order in seconds.
          </p>

          <div className="mt-5 flex flex-col gap-3 sm:flex-row sm:items-center">
            <SearchBar
              value={searchQuery}
              onChange={onSearchChange}
              placeholder={`Search biryani, dosa, paneer, or restaurants in ${city}...`}
              className="flex-1"
            />
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onExploreClick}
                className="rounded-xl bg-orange-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-orange-700"
              >
                Explore Menu
              </button>
              <button
                type="button"
                onClick={onAskGenie}
                className="inline-flex items-center gap-1.5 rounded-xl border border-orange-200 bg-orange-50 px-4 py-2.5 text-sm font-semibold text-orange-700 transition hover:bg-orange-100"
              >
                <Sparkles className="h-4 w-4" />
                Ask Genie
              </button>
            </div>
          </div>
        </div>

        <div className="hidden md:col-span-5 md:block lg:col-span-4">
          <div className="overflow-hidden rounded-2xl border border-stone-200 bg-orange-50">
            <img
              src="https://images.unsplash.com/photo-1585937421612-70a008356fbe?auto=format&fit=crop&w=700&q=80"
              alt="Fresh Indian dishes"
              className="h-48 w-full object-cover"
            />
          </div>
        </div>
      </div>
    </section>
  )
}
