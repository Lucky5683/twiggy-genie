import { useCallback, useState } from 'react'
import {
  addCartItem,
  clearCart,
  fetchCart,
  placeOrder,
  previewCheckout,
  removeCartItem,
  setCartDelivery,
  updateCartItemQty,
} from '../services/api'
import type { Cart, CheckoutPreview, Order } from '../types'

export function useCart() {
  const [cart, setCart] = useState<Cart | null>(null)
  const [checkoutPreview, setCheckoutPreview] = useState<CheckoutPreview | null>(null)
  const [busy, setBusy] = useState(false)
  const [cartError, setCartError] = useState<string | null>(null)

  const refreshCart = useCallback(async () => {
    const data = await fetchCart()
    setCart(data)
    return data
  }, [])

  const addItem = useCallback(async (dishId: string, quantity = 1) => {
    setBusy(true)
    setCartError(null)
    try {
      const updated = await addCartItem(dishId, quantity, false)
      setCart(updated)
      return updated
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Could not add item to cart.'
      if (msg.toLowerCase().includes('already contains items from restaurant')) {
        const confirmed = window.confirm(
          `${msg}\n\nReplace your current cart with this restaurant?`,
        )
        if (confirmed) {
          const replaced = await addCartItem(dishId, quantity, true)
          setCart(replaced)
          return replaced
        }
      }
      setCartError(msg)
      throw err
    } finally {
      setBusy(false)
    }
  }, [])

  const updateQty = useCallback(async (dishId: string, quantity: number) => {
    setBusy(true)
    setCartError(null)
    try {
      const updated = await updateCartItemQty(dishId, quantity)
      setCart(updated)
      setCheckoutPreview(null)
    } catch (err) {
      setCartError(err instanceof Error ? err.message : 'Could not update quantity.')
    } finally {
      setBusy(false)
    }
  }, [])

  const removeItem = useCallback(async (dishId: string) => {
    setBusy(true)
    setCartError(null)
    try {
      const updated = await removeCartItem(dishId)
      setCart(updated)
      setCheckoutPreview(null)
    } catch (err) {
      setCartError(err instanceof Error ? err.message : 'Could not remove item.')
    } finally {
      setBusy(false)
    }
  }, [])

  const emptyCart = useCallback(async () => {
    setBusy(true)
    setCartError(null)
    try {
      const updated = await clearCart()
      setCart(updated)
      setCheckoutPreview(null)
    } finally {
      setBusy(false)
    }
  }, [])

  const updateDeliveryAddress = useCallback(async (address: string, city?: string) => {
    setBusy(true)
    setCartError(null)
    try {
      const updated = await setCartDelivery(address, city)
      setCart(updated)
    } catch (err) {
      setCartError(err instanceof Error ? err.message : 'Could not update delivery address.')
    } finally {
      setBusy(false)
    }
  }, [])

  const runPreview = useCallback(
    async (opts: {
      delivery_address?: string
      delivery_city?: string
      excluded_allergens?: string[]
      dietary_preference?: string | null
    }) => {
      setBusy(true)
      setCartError(null)
      try {
        const preview = await previewCheckout(opts)
        setCheckoutPreview(preview)
        return preview
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Checkout preview failed.'
        setCartError(msg)
        throw err
      } finally {
        setBusy(false)
      }
    },
    [],
  )

  const confirmOrder = useCallback(
    async (opts: {
      high_value_confirmed?: boolean
      delivery_address?: string
      delivery_city?: string
    }): Promise<Order> => {
      setBusy(true)
      setCartError(null)
      try {
        const order = await placeOrder({
          confirmed: true,
          high_value_confirmed: opts.high_value_confirmed,
          delivery_address: opts.delivery_address,
          delivery_city: opts.delivery_city,
          idempotency_key: `web-${Date.now()}`,
        })
        setCheckoutPreview(null)
        await refreshCart()
        return order
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Order placement failed.'
        setCartError(msg)
        throw err
      } finally {
        setBusy(false)
      }
    },
    [refreshCart],
  )

  return {
    cart,
    checkoutPreview,
    setCheckoutPreview,
    busy,
    cartError,
    setCartError,
    refreshCart,
    addItem,
    updateQty,
    removeItem,
    emptyCart,
    updateDeliveryAddress,
    runPreview,
    confirmOrder,
  }
}
