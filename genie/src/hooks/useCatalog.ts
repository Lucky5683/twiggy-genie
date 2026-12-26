import { useCallback, useEffect, useState } from 'react'
import { fetchCatalogMeta, fetchDishes, fetchRestaurantMenu, fetchRestaurants } from '../services/api'
import type { CatalogMeta, Dish, Restaurant } from '../types'

export interface CatalogFilters {
  city: string
  cuisine: string
  query: string
  diet: string
  allergens: string[]
  maxPrice?: number
  minSpice?: number
  maxEta?: number
  onlyOpen: boolean
}

const DISH_PAGE_SIZE = 12

export function useCatalog(initialCity = 'Bengaluru') {
  const [meta, setMeta] = useState<CatalogMeta>({
    cities: ['Bengaluru', 'Chennai', 'Delhi', 'Hyderabad', 'Mumbai', 'Pune'],
    cuisines: [],
  })
  const [filters, setFilters] = useState<CatalogFilters>({
    city: initialCity,
    cuisine: '',
    query: '',
    diet: '',
    allergens: [],
    onlyOpen: true,
  })
  const [restaurants, setRestaurants] = useState<Restaurant[]>([])
  const [dishes, setDishes] = useState<Dish[]>([])
  const [hasMoreDishes, setHasMoreDishes] = useState(false)
  const [loading, setLoading] = useState(true)
  const [loadingMore, setLoadingMore] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const [selectedRestaurant, setSelectedRestaurant] = useState<Restaurant | null>(null)
  const [restaurantMenu, setRestaurantMenu] = useState<Dish[]>([])
  const [menuLoading, setMenuLoading] = useState(false)

  const loadMeta = useCallback(() => {
    fetchCatalogMeta()
      .then(setMeta)
      .catch(() => {
        // Non-fatal; fallback cities already seeded
      })
  }, [])

  useEffect(() => {
    loadMeta()
  }, [loadMeta])

  const loadCatalog = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const [restList, dishList] = await Promise.all([
        fetchRestaurants({
          city: filters.city || undefined,
          cuisine: filters.cuisine || undefined,
          query: filters.query || undefined,
          only_open: filters.onlyOpen,
          limit: 12,
        }),
        fetchDishes({
          city: filters.city || undefined,
          cuisine: filters.cuisine || undefined,
          query: filters.query || undefined,
          diet: filters.diet || undefined,
          allergens: filters.allergens.length ? filters.allergens : undefined,
          max_price: filters.maxPrice,
          min_spice: filters.minSpice,
          max_eta_minutes: filters.maxEta,
          only_open: filters.onlyOpen,
          limit: DISH_PAGE_SIZE,
          offset: 0,
        }),
      ])
      setRestaurants(restList)
      setDishes(dishList)
      setHasMoreDishes(dishList.length === DISH_PAGE_SIZE)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load restaurants and dishes.')
    } finally {
      setLoading(false)
    }
  }, [filters])

  useEffect(() => {
    loadCatalog()
  }, [loadCatalog])

  const loadMoreDishes = useCallback(async () => {
    setLoadingMore(true)
    try {
      const next = await fetchDishes({
        city: filters.city || undefined,
        cuisine: filters.cuisine || undefined,
        query: filters.query || undefined,
        diet: filters.diet || undefined,
        allergens: filters.allergens.length ? filters.allergens : undefined,
        max_price: filters.maxPrice,
        min_spice: filters.minSpice,
        max_eta_minutes: filters.maxEta,
        only_open: filters.onlyOpen,
        limit: DISH_PAGE_SIZE,
        offset: dishes.length,
      })
      setDishes((prev) => [...prev, ...next])
      setHasMoreDishes(next.length === DISH_PAGE_SIZE)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load more dishes.')
    } finally {
      setLoadingMore(false)
    }
  }, [filters, dishes.length])

  const openRestaurantMenu = useCallback(
    async (restaurant: Restaurant) => {
      setSelectedRestaurant(restaurant)
      setMenuLoading(true)
      try {
        const items = await fetchRestaurantMenu(restaurant.id, {
          diet: filters.diet || undefined,
          allergens: filters.allergens.length ? filters.allergens : undefined,
        })
        setRestaurantMenu(items)
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to load restaurant menu.')
      } finally {
        setMenuLoading(false)
      }
    },
    [filters.diet, filters.allergens],
  )

  const closeRestaurantMenu = useCallback(() => {
    setSelectedRestaurant(null)
    setRestaurantMenu([])
  }, [])

  const clearFilters = useCallback(() => {
    setFilters((prev) => ({
      city: prev.city,
      cuisine: '',
      query: '',
      diet: '',
      allergens: [],
      maxPrice: undefined,
      minSpice: undefined,
      maxEta: undefined,
      onlyOpen: true,
    }))
  }, [])

  const reload = useCallback(async () => {
    loadMeta()
    await loadCatalog()
  }, [loadMeta, loadCatalog])

  return {
    meta,
    filters,
    setFilters,
    clearFilters,
    restaurants,
    dishes,
    hasMoreDishes,
    loading,
    loadingMore,
    error,
    reload,
    loadMoreDishes,
    selectedRestaurant,
    restaurantMenu,
    menuLoading,
    openRestaurantMenu,
    closeRestaurantMenu,
  }
}
