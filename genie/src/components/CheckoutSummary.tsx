import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  Clock,
  MapPin,
  ShieldCheck,
  Trash2,
} from 'lucide-react'
import { useState } from 'react'
import type { CheckoutPreview } from '../types'

interface CheckoutSummaryProps {
  preview: CheckoutPreview
  busy: boolean
  onBack: () => void
  onRemoveIncompatibleItem: (dishId: string) => Promise<void>
  onUpdateAddress: (address: string) => Promise<void>
  onConfirm: (highValueConfirmed: boolean) => void
}

export function CheckoutSummary({
  preview,
  busy,
  onBack,
  onRemoveIncompatibleItem,
  onUpdateAddress,
  onConfirm,
}: CheckoutSummaryProps) {
  const [highValueAck, setHighValueAck] = useState(false)
  const [editingAddr, setEditingAddr] = useState(false)
  const [addrDraft, setAddrDraft] = useState(preview.delivery_address || '')

  const hasValidationErrors =
    preview.blocking_reasons.length > 0 || (preview.incompatible_items?.length ?? 0) > 0
  const canSubmit =
    preview.can_checkout &&
    !hasValidationErrors &&
    (!preview.requires_high_value_reconfirmation || highValueAck)

  const handleSaveAddr = async () => {
    const trimmed = addrDraft.trim()
    if (!trimmed) return
    await onUpdateAddress(trimmed)
    setEditingAddr(false)
  }

  return (
    <div className="space-y-4">
      {/* 1. Delivery Information */}
      <section className="rounded-2xl border border-stone-200 bg-stone-50 p-4 text-xs">
        <div className="flex items-start justify-between gap-2">
          <div>
            <p className="font-bold text-stone-900">{preview.restaurant_name}</p>
            <div className="mt-1 flex items-center gap-1.5 text-stone-700">
              <MapPin className="h-3.5 w-3.5 shrink-0 text-orange-600" aria-hidden="true" />
              <span>
                {preview.delivery_address || 'No delivery address set'} ({preview.delivery_city})
              </span>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setEditingAddr((v) => !v)}
            className="shrink-0 font-semibold text-orange-600 hover:underline"
          >
            {editingAddr ? 'Cancel' : 'Edit'}
          </button>
        </div>

        {editingAddr && (
          <div className="mt-2.5 flex gap-2">
            <input
              type="text"
              value={addrDraft}
              onChange={(e) => setAddrDraft(e.target.value)}
              placeholder="Enter street / flat / landmark..."
              className="flex-1 rounded-xl border border-stone-200 bg-white px-3 py-1.5 text-xs outline-none focus:border-orange-500"
            />
            <button
              type="button"
              disabled={busy || !addrDraft.trim()}
              onClick={handleSaveAddr}
              className="rounded-xl bg-stone-900 px-3 py-1.5 font-semibold text-white hover:bg-stone-800 disabled:opacity-50"
            >
              Save
            </button>
          </div>
        )}

        <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-stone-200/70 pt-2.5">
          <Clock className="h-3.5 w-3.5 text-stone-500" aria-hidden="true" />
          <span className="font-semibold text-stone-800">
            {preview.estimated_eta_minutes
              ? `~${preview.estimated_eta_minutes} mins`
              : 'ETA unavailable'}
          </span>
          <span
            className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
              preview.is_exact_eta
                ? 'bg-emerald-100 text-emerald-800'
                : 'bg-amber-100 text-amber-800'
            }`}
          >
            {preview.is_exact_eta ? 'Verified ETA' : 'Approximate ETA'}
          </span>
          {preview.eta_note && (
            <p className="w-full text-[11px] text-stone-500">{preview.eta_note}</p>
          )}
        </div>
      </section>

      {/* 2. Dietary & Allergen Validation (prominent when failed) */}
      <section
        aria-live="polite"
        className={`rounded-2xl border p-4 text-xs ${
          hasValidationErrors
            ? 'border-red-300 bg-red-50 text-red-900'
            : 'border-emerald-200 bg-emerald-50 text-emerald-900'
        }`}
      >
        <div className="flex items-start gap-2">
          {hasValidationErrors ? (
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-red-600" aria-hidden="true" />
          ) : (
            <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700" aria-hidden="true" />
          )}
          <div className="flex-1">
            <p className="font-bold">
              {hasValidationErrors
                ? 'Dietary / Safety Validation Failed'
                : 'Dietary & Allergen Check Passed'}
            </p>
            <p className="mt-0.5 text-[11px] opacity-90">{preview.dietary_and_allergen_status}</p>
          </div>
        </div>

        {preview.incompatible_items && preview.incompatible_items.length > 0 && (
          <div className="mt-3 space-y-2 border-t border-red-200 pt-2.5">
            {preview.incompatible_items.map((item) => (
              <div
                key={item.dish_id}
                className="flex items-center justify-between gap-2 rounded-xl border border-red-200 bg-white px-3 py-2"
              >
                <div className="min-w-0 flex-1">
                  <p className="truncate font-bold text-stone-900">{item.dish_name}</p>
                  <p className="text-[11px] text-red-700">{item.reason}</p>
                </div>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => onRemoveIncompatibleItem(item.dish_id)}
                  className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-red-200 bg-red-50 px-2.5 py-1 text-[11px] font-semibold text-red-700 hover:bg-red-100 disabled:opacity-50"
                >
                  <Trash2 className="h-3 w-3" aria-hidden="true" />
                  Remove
                </button>
              </div>
            ))}
          </div>
        )}

        {!preview.incompatible_items?.length &&
          preview.blocking_reasons.map((r, i) => (
            <p key={i} className="mt-1.5 text-[11px]">
              • {r}
            </p>
          ))}

        {preview.warnings.map((w, i) => (
          <p key={i} className="mt-1.5 text-[11px] text-amber-800">
            • {w}
          </p>
        ))}
      </section>

      {/* 3. Price Breakdown */}
      <section className="space-y-1.5 rounded-2xl border border-stone-200 bg-white p-4 text-xs">
        <h3 className="mb-2 font-bold text-stone-900">Bill Summary</h3>
        <div className="flex justify-between text-stone-600">
          <span>Subtotal</span>
          <span>₹{preview.subtotal}</span>
        </div>
        <div className="flex justify-between text-stone-600">
          <span>Delivery Charges</span>
          <span>₹{preview.delivery_fee}</span>
        </div>
        <div className="flex justify-between text-stone-600">
          <span>Taxes</span>
          <span>₹{preview.taxes}</span>
        </div>
        <div className="flex justify-between border-t border-stone-100 pt-2 text-sm font-extrabold text-stone-900">
          <span>Final Payable</span>
          <span>₹{preview.total_amount}</span>
        </div>
      </section>

      {preview.requires_high_value_reconfirmation && !hasValidationErrors && (
        <label className="flex cursor-pointer items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">
          <input
            type="checkbox"
            checked={highValueAck}
            onChange={(e) => setHighValueAck(e.target.checked)}
            className="mt-0.5 accent-orange-600"
          />
          <span>
            I explicitly confirm placing this high-value order above ₹2,000 (₹{preview.total_amount}).
          </span>
        </label>
      )}

      {/* 4. Distinct Action Buttons */}
      <div className="flex flex-col gap-2.5 sm:flex-row">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-stone-300 bg-white px-4 py-2.5 text-xs font-semibold text-stone-700 hover:bg-stone-50"
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          <span>{hasValidationErrors ? 'Return to Menu' : 'Back to Cart'}</span>
        </button>
        <button
          type="button"
          disabled={busy || !canSubmit}
          onClick={() => onConfirm(highValueAck)}
          className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-emerald-700 px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-emerald-800 disabled:cursor-not-allowed disabled:bg-stone-300 disabled:text-stone-600"
        >
          <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
          <span>Confirm &amp; Place Order (₹{preview.total_amount})</span>
        </button>
      </div>
    </div>
  )
}
