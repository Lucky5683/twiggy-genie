import { CheckCircle2, Loader2, Send, Sparkles, Wrench } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import type { ChatMessage, CheckoutPreview } from '../types'

interface ChatPanelProps {
  messages: ChatMessage[]
  isLoading: boolean
  statusText: string | null
  error: string | null
  onSend: (text: string) => void
  onConfirmOrder: (preview: CheckoutPreview) => void
}

const SUGGESTED_PROMPTS = [
  'Order something spicy under ₹300 that arrives in 30 minutes. No peanuts, I am vegetarian.',
  'Get me a light Jain lunch.',
  'A vegetarian dinner without dairy under ₹350.',
  'A dessert under ₹150 without tree nuts.',
]

export function ChatPanel({
  messages,
  isLoading,
  statusText,
  error,
  onSend,
  onConfirmOrder,
}: ChatPanelProps) {
  const [input, setInput] = useState('')

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault()
    const trimmed = input.trim()
    if (!trimmed || isLoading) return
    onSend(trimmed)
    setInput('')
  }

  return (
    <section className="flex h-[calc(100vh-10rem)] min-h-[520px] flex-col rounded-2xl border border-stone-200 bg-white shadow-sm">
      <div className="flex items-center justify-between border-b border-stone-100 px-5 py-3.5">
        <div className="flex items-center gap-2">
          <Sparkles className="h-4 w-4 text-brand-600" />
          <h2 className="text-sm font-semibold text-stone-900">Genie Assistant</h2>
        </div>
        {statusText && (
          <span className="flex items-center gap-1.5 text-xs text-brand-700">
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
            {statusText}
          </span>
        )}
      </div>

      <div className="flex-1 space-y-4 overflow-y-auto p-5">
        {messages.length === 0 && (
          <div className="rounded-xl border border-amber-200 bg-amber-50/60 p-4">
            <p className="text-sm font-medium text-stone-800">
              Ask Genie to find dishes, check allergens, build your cart, and prepare your bill.
            </p>
            <div className="mt-3 flex flex-wrap gap-2">
              {SUGGESTED_PROMPTS.map((p) => (
                <button
                  key={p}
                  type="button"
                  onClick={() => onSend(p)}
                  className="rounded-lg border border-amber-200 bg-white px-3 py-1.5 text-left text-xs text-stone-700 transition hover:border-brand-500 hover:text-brand-700"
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
              className={`max-w-[85%] rounded-2xl px-4 py-3 text-sm leading-relaxed whitespace-pre-wrap ${
                m.role === 'user'
                  ? 'bg-brand-600 text-white'
                  : 'border border-stone-200 bg-stone-50 text-stone-800'
              }`}
            >
              {m.content || (m.isStreaming ? '...' : '')}
            </div>

            {m.tools && m.tools.length > 0 && (
              <div className="mt-2 flex max-w-[85%] flex-wrap gap-1.5">
                {m.tools.map((t, idx) => (
                  <span
                    key={`${m.id}-tool-${idx}`}
                    title={t.summary}
                    className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-medium ${
                      t.status === 'error'
                        ? 'border-red-200 bg-red-50 text-red-700'
                        : 'border-stone-200 bg-white text-stone-600'
                    }`}
                  >
                    <Wrench className="h-3 w-3 text-brand-600" />
                    {t.tool}
                  </span>
                ))}
              </div>
            )}

            {m.awaitingConfirmation && m.checkoutPreview && m.checkoutPreview.can_checkout && (
              <div className="mt-3 w-full max-w-md rounded-xl border border-brand-200 bg-brand-50/70 p-4">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold uppercase tracking-wide text-brand-700">
                    Order Confirmation Required
                  </span>
                  <span className="text-sm font-bold text-stone-900">
                    ₹{m.checkoutPreview.total_amount}
                  </span>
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
                  disabled={isLoading}
                  onClick={() => onConfirmOrder(m.checkoutPreview!)}
                  className="mt-3 inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-brand-600 px-3 py-2 text-xs font-semibold text-white transition hover:bg-brand-700 disabled:opacity-50"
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

        {error && (
          <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
            {error}
          </div>
        )}
      </div>

      <form onSubmit={handleSubmit} className="border-t border-stone-100 p-3.5">
        <div className="flex items-center gap-2">
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Describe what you'd like to eat, budget, allergies, or delivery time..."
            className="flex-1 rounded-xl border border-stone-200 bg-stone-50 px-4 py-2.5 text-sm text-stone-900 outline-none transition focus:border-brand-500 focus:bg-white"
          />
          <button
            type="submit"
            disabled={isLoading || !input.trim()}
            className="inline-flex items-center gap-1.5 rounded-xl bg-brand-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-brand-700 disabled:opacity-50"
          >
            {isLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
            Send
          </button>
        </div>
      </form>
    </section>
  )
}
