import { CheckCircle2, Loader2, Send, Sparkles, Wrench, X } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import type { ChatMessage, CheckoutPreview } from '../types'

interface GenieChatDrawerProps {
  open: boolean
  messages: ChatMessage[]
  isStreaming: boolean
  statusText: string | null
  error: string | null
  onClose: () => void
  onSend: (text: string) => void
  onConfirmOrder: (preview: CheckoutPreview) => void
}

const SUGGESTED_PROMPTS = [
  'Find spicy vegetarian food under ₹300.',
  'Get me a light Jain lunch.',
  'Find dinner without dairy under ₹350.',
  'Suggest desserts under ₹150.',
]

const FRIENDLY_TOOL_LABELS: Record<string, string> = {
  search_restaurants: 'Searching restaurants',
  get_menu: 'Checking restaurant menu',
  search_menu_items: 'Finding matching dishes',
  filter_dishes_by_diet: 'Checking dietary preferences',
  filter_dishes_by_allergens: 'Checking allergens',
  filter_dishes_by_budget: 'Checking budget',
  filter_dishes_by_eta: 'Checking delivery estimates',
  get_cart: 'Reading your cart',
  add_to_cart: 'Updating your cart',
  preview_checkout: 'Preparing your bill',
  place_order: 'Placing your order',
  track_order: 'Checking order status',
}

export function GenieChatDrawer({
  open,
  messages,
  isStreaming,
  statusText,
  error,
  onClose,
  onSend,
  onConfirmOrder,
}: GenieChatDrawerProps) {
  const [input, setInput] = useState('')

  if (!open) return null

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault()
    if (!input.trim() || isStreaming) return
    onSend(input)
    setInput('')
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Ask Genie AI Assistant"
      className="fixed inset-0 z-50 flex justify-end bg-stone-900/35"
    >
      <div className="flex h-full w-full max-w-md flex-col bg-white shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-stone-200 bg-orange-600 px-5 py-4 text-white">
          <div className="flex items-center gap-2.5">
            <Sparkles className="h-5 w-5" />
            <div>
              <h2 className="text-base font-bold">Ask Genie</h2>
              <p className="text-xs text-orange-100">Allergy-safe AI ordering over MCP</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Genie"
            className="rounded-lg p-1.5 text-orange-100 hover:bg-orange-700 hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Messages */}
        <div className="flex-1 space-y-4 overflow-y-auto bg-[#FAF8F5] p-4">
          {messages.length === 0 && (
            <div className="rounded-2xl border border-orange-200 bg-white p-4">
              <p className="text-sm font-semibold text-stone-900">
                Hi! I&apos;m Genie. Tell me what you&apos;re craving, and I&apos;ll help you find
                something delicious.
              </p>
              <div className="mt-3 space-y-2">
                {SUGGESTED_PROMPTS.map((p) => (
                  <button
                    key={p}
                    type="button"
                    onClick={() => onSend(p)}
                    className="block w-full rounded-xl border border-stone-200 bg-stone-50 px-3 py-2 text-left text-xs font-medium text-stone-700 transition hover:border-orange-400 hover:bg-orange-50 hover:text-orange-800"
                  >
                    {p}
                  </button>
                ))}
              </div>
            </div>
          )}

          {messages.map((m) => (
            <div
              key={m.id}
              className={`flex flex-col ${m.role === 'user' ? 'items-end' : 'items-start'}`}
            >
              <div
                className={`max-w-[88%] rounded-2xl px-4 py-2.5 text-sm leading-relaxed whitespace-pre-wrap ${
                  m.role === 'user'
                    ? 'bg-orange-600 text-white'
                    : 'border border-stone-200 bg-white text-stone-800 shadow-sm'
                }`}
              >
                {m.content || (m.isStreaming ? 'Thinking...' : '')}
              </div>

              {m.tools && m.tools.length > 0 && (
                <div className="mt-1.5 flex max-w-[88%] flex-wrap gap-1.5">
                  {m.tools.map((t, idx) => (
                    <span
                      key={`${m.id}-tool-${idx}`}
                      className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-medium ${
                        t.status === 'error'
                          ? 'border-red-200 bg-red-50 text-red-700'
                          : 'border-stone-200 bg-white text-stone-600'
                      }`}
                    >
                      <Wrench className="h-3 w-3 text-orange-600" />
                      {FRIENDLY_TOOL_LABELS[t.tool] || t.tool}
                    </span>
                  ))}
                </div>
              )}

              {m.awaitingConfirmation && m.checkoutPreview && m.checkoutPreview.can_checkout && (
                <div className="mt-2.5 w-full max-w-[92%] rounded-2xl border border-orange-200 bg-white p-3.5 shadow-sm">
                  <div className="flex items-center justify-between text-xs font-bold text-orange-700">
                    <span>CONFIRM ORDER</span>
                    <span className="text-sm text-stone-900">₹{m.checkoutPreview.total_amount}</span>
                  </div>
                  <p className="mt-1 text-xs text-stone-600">
                    {m.checkoutPreview.restaurant_name} • ETA ~
                    {m.checkoutPreview.estimated_eta_minutes ?? 'N/A'} mins
                  </p>
                  <p className="mt-1 text-[11px] text-emerald-700">
                    {m.checkoutPreview.dietary_and_allergen_status}
                  </p>
                  <button
                    type="button"
                    disabled={isStreaming}
                    onClick={() => onConfirmOrder(m.checkoutPreview!)}
                    className="mt-3 inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-emerald-700 px-3 py-2 text-xs font-semibold text-white transition hover:bg-emerald-800 disabled:opacity-50"
                  >
                    <CheckCircle2 className="h-4 w-4" />
                    {m.checkoutPreview.requires_high_value_reconfirmation
                      ? `Confirm High-Value Order (₹${m.checkoutPreview.total_amount})`
                      : `Confirm & Place Order (₹${m.checkoutPreview.total_amount})`}
                  </button>
                </div>
              )}
            </div>
          ))}

          {statusText && (
            <div className="flex items-center gap-2 text-xs font-medium text-orange-700">
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
              {statusText}
            </div>
          )}

          {error && (
            <div className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
              {error}
            </div>
          )}
        </div>

        {/* Input */}
        <form onSubmit={handleSubmit} className="border-t border-stone-200 bg-white p-3.5">
          <div className="flex items-center gap-2">
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask for veg, Jain, spicy, under ₹300..."
              className="flex-1 rounded-xl border border-stone-200 bg-stone-50 px-3.5 py-2.5 text-sm text-stone-900 outline-none focus:border-orange-500 focus:bg-white"
            />
            <button
              type="submit"
              disabled={isStreaming || !input.trim()}
              aria-label="Send message"
              className="inline-flex items-center justify-center rounded-xl bg-orange-600 p-2.5 text-white transition hover:bg-orange-700 disabled:opacity-50"
            >
              {isStreaming ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Send className="h-4 w-4" />
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
