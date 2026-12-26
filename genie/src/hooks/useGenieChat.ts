import { useCallback, useState } from 'react'
import { placeOrder, streamAgentChat } from '../services/api'
import type { ChatMessage, CheckoutPreview, Order, User } from '../types'

export function useGenieChat(
  user: User | null,
  onCartChanged: () => Promise<unknown>,
  onOrderPlaced: (order: Order) => Promise<unknown>,
) {
  const [messages, setMessages] = useState<ChatMessage[]>([])
  const [isStreaming, setIsStreaming] = useState(false)
  const [statusText, setStatusText] = useState<string | null>(null)
  const [chatError, setChatError] = useState<string | null>(null)

  const sendMessage = useCallback(
    async (text: string) => {
      const trimmed = text.trim()
      if (!trimmed || isStreaming) return

      setChatError(null)
      const userMsg: ChatMessage = { id: `u-${Date.now()}`, role: 'user', content: trimmed }
      const assistantId = `a-${Date.now()}`
      const assistantMsg: ChatMessage = {
        id: assistantId,
        role: 'assistant',
        content: '',
        tools: [],
        isStreaming: true,
      }

      const historyPayload = messages.map((m) => ({ role: m.role, content: m.content }))
      setMessages((prev) => [...prev, userMsg, assistantMsg])
      setIsStreaming(true)

      try {
        await streamAgentChat(
          {
            message: trimmed,
            history: historyPayload,
            city: user?.default_city,
            delivery_address: user?.default_address || undefined,
            diet: user?.dietary_preference,
            allergens: user?.allergens,
          },
          {
            onStatus: (msg) => setStatusText(msg),
            onTool: (tool) => {
              setMessages((prev) =>
                prev.map((m) =>
                  m.id === assistantId ? { ...m, tools: [...(m.tools || []), tool] } : m,
                ),
              )
            },
            onToken: (token) => {
              setMessages((prev) =>
                prev.map((m) =>
                  m.id === assistantId ? { ...m, content: m.content + token } : m,
                ),
              )
            },
            onDone: (done) => {
              setMessages((prev) =>
                prev.map((m) =>
                  m.id === assistantId
                    ? {
                        ...m,
                        content: done.reply,
                        tools: done.tools_executed,
                        checkoutPreview: done.checkout_preview,
                        awaitingConfirmation: done.awaiting_confirmation,
                        placedOrder: done.placed_order,
                        isStreaming: false,
                      }
                    : m,
                ),
              )
            },
          },
        )
        await onCartChanged()
      } catch (err) {
        setChatError(err instanceof Error ? err.message : 'Genie failed to respond.')
        setMessages((prev) => prev.filter((m) => m.id !== assistantId))
      } finally {
        setIsStreaming(false)
        setStatusText(null)
      }
    },
    [isStreaming, messages, onCartChanged, user],
  )

  const confirmGenieOrder = useCallback(
    async (preview: CheckoutPreview) => {
      setChatError(null)
      setIsStreaming(true)
      try {
        const order = await placeOrder({
          confirmed: true,
          high_value_confirmed: preview.requires_high_value_reconfirmation,
          delivery_address: preview.delivery_address || user?.default_address || undefined,
          delivery_city: preview.delivery_city || user?.default_city,
          idempotency_key: `genie-${Date.now()}`,
        })
        setMessages((prev) => [
          ...prev,
          {
            id: `ord-${Date.now()}`,
            role: 'assistant',
            content: `Order ${order.id} is confirmed with ${order.restaurant_name || order.restaurant_id}! Total: ₹${order.total_amount}. Status: ${order.status}.`,
            placedOrder: order,
          },
        ])
        await onCartChanged()
        await onOrderPlaced(order)
      } catch (err) {
        setChatError(err instanceof Error ? err.message : 'Could not confirm order.')
      } finally {
        setIsStreaming(false)
      }
    },
    [onCartChanged, onOrderPlaced, user],
  )

  return {
    messages,
    isStreaming,
    statusText,
    chatError,
    sendMessage,
    confirmGenieOrder,
  }
}
