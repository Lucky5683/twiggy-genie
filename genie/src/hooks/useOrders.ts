import { useCallback, useRef, useState } from 'react'
import { cancelOrder, fetchOrders } from '../services/api'
import type { Order } from '../types'

export function useOrders() {
  const [orders, setOrders] = useState<Order[]>([])
  const [ordersLoading, setOrdersLoading] = useState(false)
  const [updatingOrderId, setUpdatingOrderId] = useState<string | null>(null)
  const [ordersError, setOrdersError] = useState<string | null>(null)
  const inFlightRef = useRef<Set<string>>(new Set())

  const refreshOrders = useCallback(async () => {
    setOrdersLoading(true)
    setOrdersError(null)
    try {
      const list = await fetchOrders()
      setOrders(list)
      return list
    } catch (err) {
      setOrdersError(err instanceof Error ? err.message : 'Failed to load orders.')
      return []
    } finally {
      setOrdersLoading(false)
    }
  }, [])

  const cancelUserOrder = useCallback(async (orderId: string) => {
    if (inFlightRef.current.has(orderId)) return null
    inFlightRef.current.add(orderId)
    setUpdatingOrderId(orderId)
    setOrdersError(null)
    try {
      const updated = await cancelOrder(orderId)
      setOrders((prev) => prev.map((o) => (o.id === orderId ? updated : o)))
      const latest = await fetchOrders()
      setOrders(latest)
      return updated
    } catch (err) {
      setOrdersError(err instanceof Error ? err.message : 'Failed to cancel order.')
      return null
    } finally {
      inFlightRef.current.delete(orderId)
      setUpdatingOrderId(null)
    }
  }, [])

  return {
    orders,
    ordersLoading,
    updatingOrderId,
    ordersError,
    refreshOrders,
    cancelUserOrder,
  }
}
