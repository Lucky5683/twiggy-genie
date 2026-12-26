import { MapPin, Package, ShoppingBag, Sparkles, User as UserIcon, UtensilsCrossed } from 'lucide-react'
import type { User } from '../types'
import { SearchBar } from './SearchBar'

interface HeaderProps {
  user: User | null
  cities: string[]
  selectedCity: string
  searchQuery: string
  cartCount: number
  ordersCount: number
  onCityChange: (city: string) => void
  onSearchChange: (q: string) => void
  onOpenCart: () => void
  onOpenOrders: () => void
  onOpenGenie: () => void
}

export function Header({
  user,
  cities,
  selectedCity,
  searchQuery,
  cartCount,
  ordersCount,
  onCityChange,
  onSearchChange,
  onOpenCart,
  onOpenOrders,
  onOpenGenie,
}: HeaderProps) {
  return (
    <header className="sticky top-0 z-30 border-b border-stone-200 bg-white/95 backdrop-blur">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-3">
        {/* Left: Brand */}
        <div className="flex shrink-0 items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-orange-600 text-white shadow-sm">
            <UtensilsCrossed className="h-5 w-5" />
          </div>
          <div className="leading-tight">
            <span className="text-base font-extrabold tracking-tight text-stone-900 sm:text-lg">
              Twiggy <span className="text-orange-600">Genie</span>
            </span>
            <p className="hidden text-[11px] text-stone-500 sm:block">Fresh food, fast delivery</p>
          </div>
        </div>

        {/* Center: Location + Search (desktop/tablet) */}
        <div className="hidden max-w-xl flex-1 items-center gap-2 md:flex">
          <label className="flex shrink-0 items-center gap-1.5 rounded-xl border border-stone-200 bg-stone-50 px-3 py-2 text-xs font-semibold text-stone-800">
            <MapPin className="h-4 w-4 text-orange-600" />
            <select
              aria-label="Select city"
              value={selectedCity}
              onChange={(e) => onCityChange(e.target.value)}
              className="bg-transparent outline-none"
            >
              {cities.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </label>
          <SearchBar value={searchQuery} onChange={onSearchChange} className="flex-1" />
        </div>

        {/* Right: Orders, Cart, Profile, Ask Genie */}
        <div className="flex shrink-0 items-center gap-2">
          <button
            type="button"
            onClick={onOpenOrders}
            className="inline-flex items-center gap-1.5 rounded-xl border border-stone-200 bg-white px-3 py-2 text-xs font-semibold text-stone-700 transition hover:border-stone-300 hover:bg-stone-50"
          >
            <Package className="h-4 w-4 text-stone-600" />
            <span className="hidden sm:inline">Orders</span>
            {ordersCount > 0 && (
              <span className="rounded-full bg-stone-200 px-1.5 py-0.5 text-[10px] font-bold text-stone-800">
                {ordersCount}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={onOpenCart}
            className="inline-flex items-center gap-1.5 rounded-xl border border-stone-200 bg-white px-3 py-2 text-xs font-semibold text-stone-700 transition hover:border-orange-300 hover:bg-orange-50"
          >
            <ShoppingBag className="h-4 w-4 text-orange-600" />
            <span className="hidden sm:inline">Cart</span>
            <span className="rounded-full bg-orange-600 px-1.5 py-0.5 text-[10px] font-bold text-white">
              {cartCount}
            </span>
          </button>

          {user && (
            <div
              title={`${user.name} (${user.email})`}
              className="hidden items-center gap-1.5 rounded-xl border border-stone-200 bg-stone-50 px-2.5 py-2 text-xs font-medium text-stone-700 lg:inline-flex"
            >
              <UserIcon className="h-3.5 w-3.5 text-stone-500" />
              <span className="max-w-[90px] truncate">{user.name}</span>
            </div>
          )}

          <button
            type="button"
            onClick={onOpenGenie}
            className="inline-flex items-center gap-1.5 rounded-xl bg-orange-600 px-3.5 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-orange-700"
          >
            <Sparkles className="h-4 w-4" />
            <span>Ask Genie</span>
          </button>
        </div>
      </div>

      {/* Mobile city selector bar */}
      <div className="flex items-center gap-2 border-t border-stone-100 px-4 py-2 md:hidden">
        <MapPin className="h-4 w-4 shrink-0 text-orange-600" />
        <select
          aria-label="Select city mobile"
          value={selectedCity}
          onChange={(e) => onCityChange(e.target.value)}
          className="bg-transparent text-xs font-semibold text-stone-800 outline-none"
        >
          {cities.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>
      </div>
    </header>
  )
}
