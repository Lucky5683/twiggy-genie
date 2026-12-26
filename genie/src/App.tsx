import { useEffect, useState } from 'react'
import { CartDrawer } from './components/CartDrawer'
import { CategoryList } from './components/CategoryList'
import { DishGrid } from './components/DishGrid'
import { FilterPanel } from './components/FilterPanel'
import { GenieChatDrawer } from './components/GenieChatDrawer'
import { Header } from './components/Header'
import { Hero } from './components/Hero'
import { LoadingState } from './components/LoadingState'
import { OperatorDashboard } from './components/OperatorDashboard'
import { OrdersDrawer } from './components/OrdersDrawer'
import { RestaurantGrid } from './components/RestaurantGrid'
import { RestaurantMenuModal } from './components/RestaurantMenuModal'
import { useAuth } from './hooks/useAuth'
import { useCart } from './hooks/useCart'
import { useCatalog } from './hooks/useCatalog'
import { useGenieChat } from './hooks/useGenieChat'
import { useOrders } from './hooks/useOrders'
import type { Dish } from './types'

export function App() {
  const [route, setRoute] = useState(() => window.location.pathname)
  const { user, authError, updateUserPrefs } = useAuth()
  const catalog = useCatalog('Bengaluru')
  const cartState = useCart()
  const ordersState = useOrders()

  useEffect(() => {
    const onPop = () => setRoute(window.location.pathname)
    window.addEventListener('popstate', onPop)
    return () => window.removeEventListener('popstate', onPop)
  }, [])

  const navigate = (path: string) => {
    window.history.pushState({}, '', path)
    setRoute(path)
  }

  const [genieOpen, setGenieOpen] = useState(false)
  const [cartOpen, setCartOpen] = useState(false)
  const [ordersOpen, setOrdersOpen] = useState(false)
  const [addingDishId, setAddingDishId] = useState<string | null>(null)
  const [toast, setToast] = useState<string | null>(null)

  const genie = useGenieChat(
    user,
    cartState.refreshCart,
    async () => {
      await ordersState.refreshOrders()
      setGenieOpen(false)
      setOrdersOpen(true)
    },
  )

  useEffect(() => {
    if (user) {
      cartState.refreshCart().catch(() => {})
      ordersState.refreshOrders().catch(() => {})
    }
  }, [user, cartState.refreshCart, ordersState.refreshOrders])

  const showToast = (msg: string) => {
    setToast(msg)
    window.setTimeout(() => setToast(null), 3000)
  }

  const handleCityChange = async (city: string) => {
    catalog.setFilters((prev) => ({ ...prev, city }))
    if (user) {
      await updateUserPrefs({
        default_city: city,
        default_address: `100 Main Road, ${city}`,
      }).catch(() => {})
    }
  }

  const handleAddToCart = async (dish: Dish) => {
    setAddingDishId(dish.id)
    try {
      await cartState.addItem(dish.id, 1)
      showToast(`Added ${dish.name} to cart`)
    } catch {
      // Error surfaced in cartState.cartError
    } finally {
      setAddingDishId(null)
    }
  }

  const combinedError = authError || catalog.error || cartState.cartError

  if (route.startsWith('/operator')) {
    return <OperatorDashboard onBackToStore={() => navigate('/')} />
  }

  return (
    <div className="min-h-screen bg-[#FAF8F5] text-stone-900">
      <Header
        user={user}
        cities={catalog.meta.cities}
        selectedCity={catalog.filters.city}
        searchQuery={catalog.filters.query}
        cartCount={cartState.cart?.item_count ?? 0}
        ordersCount={ordersState.orders.length}
        onCityChange={handleCityChange}
        onSearchChange={(q) => catalog.setFilters((prev) => ({ ...prev, query: q }))}
        onOpenCart={() => setCartOpen(true)}
        onOpenOrders={() => {
          ordersState.refreshOrders()
          setOrdersOpen(true)
        }}
        onOpenGenie={() => setGenieOpen(true)}
      />

      <Hero
        city={catalog.filters.city}
        searchQuery={catalog.filters.query}
        onSearchChange={(q) => catalog.setFilters((prev) => ({ ...prev, query: q }))}
        onAskGenie={() => setGenieOpen(true)}
        onExploreClick={() => {
          document.getElementById('dishes-section')?.scrollIntoView({ behavior: 'smooth' })
        }}
      />

      <main className="mx-auto max-w-7xl space-y-8 px-4 py-7">
        {combinedError && (
          <div className="flex items-center justify-between rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
            <span>{combinedError}</span>
            <button
              type="button"
              onClick={catalog.reload}
              className="rounded-lg bg-red-600 px-3 py-1 text-xs font-semibold text-white hover:bg-red-700"
            >
              Retry
            </button>
          </div>
        )}

        <CategoryList
          cuisines={catalog.meta.cuisines}
          selectedCuisine={catalog.filters.cuisine}
          onSelectCuisine={(c) => catalog.setFilters((prev) => ({ ...prev, cuisine: c }))}
        />

        <FilterPanel
          filters={catalog.filters}
          onChange={catalog.setFilters}
          onClear={catalog.clearFilters}
        />

        {catalog.loading ? (
          <LoadingState />
        ) : catalog.error ? (
          <div
            role="alert"
            className="rounded-2xl border border-red-200 bg-white p-6 text-center shadow-sm"
          >
            <p className="text-base font-bold text-red-700">Could not load restaurants and dishes</p>
            <p className="mt-1 text-sm text-stone-600">{catalog.error}</p>
            <button
              type="button"
              onClick={catalog.reload}
              className="mt-4 rounded-xl bg-orange-600 px-5 py-2 text-sm font-semibold text-white hover:bg-orange-700"
            >
              Retry
            </button>
          </div>
        ) : (
          <>
            <RestaurantGrid
              restaurants={catalog.restaurants}
              city={catalog.filters.city}
              onSelectRestaurant={catalog.openRestaurantMenu}
              onClearFilters={catalog.clearFilters}
            />

            <DishGrid
              dishes={catalog.dishes}
              hasMore={catalog.hasMoreDishes}
              loadingMore={catalog.loadingMore}
              addingDishId={addingDishId}
              onLoadMore={catalog.loadMoreDishes}
              onAddToCart={handleAddToCart}
              onClearFilters={catalog.clearFilters}
            />
          </>
        )}
      </main>

      <RestaurantMenuModal
        restaurant={catalog.selectedRestaurant}
        menu={catalog.restaurantMenu}
        loading={catalog.menuLoading}
        addingDishId={addingDishId}
        onClose={catalog.closeRestaurantMenu}
        onAddToCart={handleAddToCart}
      />

      <GenieChatDrawer
        open={genieOpen}
        messages={genie.messages}
        isStreaming={genie.isStreaming}
        statusText={genie.statusText}
        error={genie.chatError}
        onClose={() => setGenieOpen(false)}
        onSend={genie.sendMessage}
        onConfirmOrder={genie.confirmGenieOrder}
      />

      <CartDrawer
        open={cartOpen}
        cart={cartState.cart}
        checkoutPreview={cartState.checkoutPreview}
        busy={cartState.busy}
        error={cartState.cartError}
        onClose={() => setCartOpen(false)}
        onUpdateQty={cartState.updateQty}
        onRemoveItem={cartState.removeItem}
        onClear={cartState.emptyCart}
        onUpdateAddress={(addr) =>
          cartState.updateDeliveryAddress(addr, catalog.filters.city)
        }
        onPreviewCheckout={() =>
          cartState.runPreview({
            delivery_address: cartState.cart?.delivery_address || user?.default_address || undefined,
            delivery_city: catalog.filters.city,
            excluded_allergens: catalog.filters.allergens.length
              ? catalog.filters.allergens
              : user?.allergens,
            dietary_preference: catalog.filters.diet || user?.dietary_preference,
          })
        }
        onBackFromCheckout={() => cartState.setCheckoutPreview(null)}
        onConfirmOrder={async (highValueConfirmed) => {
          await cartState.confirmOrder({
            high_value_confirmed: highValueConfirmed,
            delivery_address:
              cartState.checkoutPreview?.delivery_address ||
              user?.default_address ||
              undefined,
            delivery_city: catalog.filters.city,
          })
          await ordersState.refreshOrders()
          setCartOpen(false)
          setOrdersOpen(true)
          showToast('Order placed successfully!')
        }}
      />

      <OrdersDrawer
        open={ordersOpen}
        orders={ordersState.orders}
        loading={ordersState.ordersLoading}
        updatingOrderId={ordersState.updatingOrderId}
        error={ordersState.ordersError}
        onClose={() => setOrdersOpen(false)}
        onRefresh={ordersState.refreshOrders}
        onCancel={ordersState.cancelUserOrder}
      />

      {toast && (
        <div className="fixed bottom-5 left-1/2 z-50 -translate-x-1/2 rounded-full bg-stone-900 px-4 py-2 text-xs font-semibold text-white shadow-lg">
          {toast}
        </div>
      )}
    </div>
  )
}

export default App
