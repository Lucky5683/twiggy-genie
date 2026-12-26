import { ShoppingBag, X } from 'lucide-react'
import { useState } from 'react'
import type { Cart, CheckoutPreview } from '../types'
import { CartItemRow } from './CartItemRow'
import { CheckoutSummary } from './CheckoutSummary'

interface CartDrawerProps {
  open: boolean
  cart: Cart | null
  checkoutPreview: CheckoutPreview | null
  busy: boolean
  error: string | null
  onClose: () => void
  onUpdateQty: (dishId: string, qty: number) => void
  onRemoveItem: (dishId: string) => Promise<void> | void
  onClear: () => void
  onUpdateAddress: (address: string) => Promise<void>
  onPreviewCheckout: () => Promise<unknown>
  onBackFromCheckout: () => void
  onConfirmOrder: (highValueConfirmed: boolean) => Promise<void>
}

export function CartDrawer({
  open,
  cart,
  checkoutPreview,
  busy,
  error,
  onClose,
  onUpdateQty,
  onRemoveItem,
  onClear,
  onUpdateAddress,
  onPreviewCheckout,
  onBackFromCheckout,
  onConfirmOrder,
}: CartDrawerProps) {
  const [addressInput, setAddressInput] = useState('')

  if (!open) return null

  const hasItems = Boolean(cart && cart.items.length > 0)
  const effectiveAddress = addressInput || cart?.delivery_address || ''

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Shopping Cart"
      className="fixed inset-0 z-50 flex justify-end bg-stone-900/35"
    >
      <div className="flex h-full w-full max-w-md flex-col bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-stone-200 px-5 py-4">
          <div className="flex items-center gap-2">
            <ShoppingBag className="h-5 w-5 text-orange-600" />
            <h2 className="text-base font-bold text-stone-900">
              {checkoutPreview ? 'Checkout Review' : 'Your Cart'}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Cart"
            className="rounded-lg p-1.5 text-stone-500 hover:bg-stone-100 hover:text-stone-900"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5">
          {error && (
            <div className="mb-4 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
              {error}
            </div>
          )}

          {checkoutPreview ? (
            <CheckoutSummary
              preview={checkoutPreview}
              busy={busy}
              onBack={onBackFromCheckout}
              onRemoveIncompatibleItem={async (dishId) => {
                await onRemoveItem(dishId)
                if ((cart?.items.length ?? 0) > 1) {
                  await onPreviewCheckout()
                }
              }}
              onUpdateAddress={async (addr) => {
                await onUpdateAddress(addr)
                await onPreviewCheckout()
              }}
              onConfirm={onConfirmOrder}
            />
          ) : !hasItems ? (
            <div className="py-16 text-center">
              <ShoppingBag className="mx-auto h-10 w-10 text-stone-300" />
              <p className="mt-3 text-sm font-semibold text-stone-800">Your cart is empty</p>
              <p className="mt-1 text-xs text-stone-500">
                Add dishes from any restaurant or ask Genie to help you pick!
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="flex items-center justify-between rounded-xl bg-stone-50 px-3.5 py-2.5 text-xs">
                <div>
                  <p className="font-bold text-stone-900">{cart!.restaurant_name}</p>
                  <p className="text-stone-500">
                    {cart!.restaurant_city} • ETA ~{cart!.estimated_eta_minutes ?? 'N/A'} mins
                  </p>
                </div>
                <button
                  type="button"
                  disabled={busy}
                  onClick={onClear}
                  className="font-semibold text-red-600 hover:underline"
                >
                  Clear
                </button>
              </div>

              <ul className="divide-y divide-stone-100">
                {cart!.items.map((item) => (
                  <CartItemRow
                    key={item.id}
                    item={item}
                    busy={busy}
                    onUpdateQty={onUpdateQty}
                    onRemove={onRemoveItem}
                  />
                ))}
              </ul>

              <div className="space-y-1.5 border-t border-stone-100 pt-3 text-xs">
                <label className="block font-semibold text-stone-700">Delivery Address</label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={effectiveAddress}
                    onChange={(e) => setAddressInput(e.target.value)}
                    placeholder="Enter delivery address..."
                    className="flex-1 rounded-xl border border-stone-200 bg-stone-50 px-3 py-2 text-xs text-stone-900 outline-none focus:border-orange-500 focus:bg-white"
                  />
                  {addressInput && addressInput !== cart?.delivery_address && (
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => onUpdateAddress(addressInput)}
                      className="rounded-xl border border-stone-200 px-3 py-2 text-xs font-semibold text-stone-700 hover:bg-stone-100"
                    >
                      Save
                    </button>
                  )}
                </div>
              </div>

              <div className="space-y-1.5 border-t border-stone-100 pt-3 text-xs text-stone-600">
                <div className="flex justify-between">
                  <span>Subtotal</span>
                  <span>₹{cart!.subtotal}</span>
                </div>
                <div className="flex justify-between">
                  <span>Delivery Charges</span>
                  <span>₹{cart!.delivery_fee}</span>
                </div>
                <div className="flex justify-between pt-1 text-sm font-extrabold text-stone-900">
                  <span>Total</span>
                  <span>₹{cart!.total_amount}</span>
                </div>
              </div>
            </div>
          )}
        </div>

        {!checkoutPreview && hasItems && (
          <div className="border-t border-stone-200 p-4">
            <button
              type="button"
              disabled={busy}
              onClick={onPreviewCheckout}
              className="w-full rounded-xl bg-orange-600 px-4 py-3 text-sm font-semibold text-white transition hover:bg-orange-700 disabled:opacity-50"
            >
              Proceed to Checkout (₹{cart!.total_amount})
            </button>
          </div>
        )}
      </div>
    </div>
  )
}
