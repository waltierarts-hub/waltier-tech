import React, { useState } from 'react';
import { CartItem, Coupon } from '../types';
import { X, Trash2, ShoppingBag, ArrowRight, Tag, Check } from 'lucide-react';
import { apiValidateCoupon } from '../lib/api';

interface CartDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  cart: CartItem[];
  onUpdateQuantity: (cartItemId: string, newQty: number) => void;
  onRemoveItem: (cartItemId: string) => void;
  onProceedToCheckout: () => void;
  appliedCoupon: Coupon | null;
  setAppliedCoupon: (coupon: Coupon | null) => void;
  freeShippingThreshold?: number;
}

export const CartDrawer: React.FC<CartDrawerProps> = ({
  isOpen,
  onClose,
  cart,
  onUpdateQuantity,
  onRemoveItem,
  onProceedToCheckout,
  appliedCoupon,
  setAppliedCoupon,
  freeShippingThreshold = 599,
}) => {
  const [couponInput, setCouponInput] = useState('');
  const [couponError, setCouponError] = useState('');
  const [validatingCoupon, setValidatingCoupon] = useState(false);

  if (!isOpen) return null;

  const subtotal = cart.reduce((sum, item) => sum + item.price * item.quantity, 0);
  const discountAmount = appliedCoupon ? Math.round((subtotal * appliedCoupon.discountPercent) / 100) : 0;
  const shippingCharge = subtotal >= freeShippingThreshold || subtotal === 0 ? 0 : 79;
  const total = Math.max(0, subtotal - discountAmount + shippingCharge);
  const progressToFreeShipping = Math.min(100, (subtotal / Math.max(1, freeShippingThreshold)) * 100);

  const handleApplyCoupon = async (codeToApply?: string) => {
    const code = (codeToApply || couponInput).trim().toUpperCase();
    if (!code) return;
    setValidatingCoupon(true);
    try {
      const result = await apiValidateCoupon(code, subtotal);
      setAppliedCoupon(result.coupon ?? null);
      setCouponError('');
      setCouponInput('');
    } catch (err: any) {
      setCouponError(err?.message || 'Invalid coupon code. Try WALTIER10.');
    } finally {
      setValidatingCoupon(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 overflow-hidden">
      <div className="absolute inset-0 bg-black/75 backdrop-blur-sm transition-opacity" onClick={onClose} />

      <div className="absolute inset-y-0 right-0 max-w-full flex pl-8">
        <div className="w-screen max-w-md bg-[#0B0B10] border-l border-white/[0.08] text-[#F5F3F3] flex flex-col shadow-2xl animate-slideLeft">
          {/* Header */}
          <div className="p-6 border-b border-white/[0.08] flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <ShoppingBag className="w-5 h-5 text-[#FF1838]" />
              <h2 className="font-display font-bold text-lg">
                Your Bag ({cart.reduce((a, c) => a + c.quantity, 0)})
              </h2>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close cart"
              className="w-8 h-8 rounded-full bg-[#15151E] border border-white/10 flex items-center justify-center text-[#A5A1A5] hover:text-white transition cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Free Shipping Progress */}
          <div className="bg-[#111118] p-4 border-b border-white/[0.07]">
            <div className="flex justify-between text-xs mb-2">
              <span className="text-[#A5A1A5]">
                {subtotal >= freeShippingThreshold
                  ? 'Free Pan-India Express Shipping Unlocked!'
                  : `Add ₹${freeShippingThreshold - subtotal} more for Free Shipping`}
              </span>
              <span className="font-mono-num font-bold text-[#F5F3F3]">
                {Math.round(progressToFreeShipping)}%
              </span>
            </div>
            <div className="w-full bg-white/10 h-1.5 rounded-full overflow-hidden">
              <div
                className="bg-gradient-to-r from-[#FF1838] to-[#FF5368] h-full transition-all duration-500 rounded-full"
                style={{ width: `${progressToFreeShipping}%` }}
              />
            </div>
          </div>

          {/* Cart Items */}
          <div className="flex-1 overflow-y-auto p-5 space-y-3.5">
            {cart.length === 0 ? (
              <div className="text-center py-16 space-y-4">
                <div className="w-16 h-16 rounded-full bg-[#14141D] border border-white/10 flex items-center justify-center mx-auto text-[#A5A1A5]">
                  <ShoppingBag className="w-7 h-7" />
                </div>
                <h3 className="font-display font-bold text-base text-[#F5F3F3]">Your bag is empty</h3>
                <p className="text-xs text-[#A5A1A5] max-w-xs mx-auto">
                  Explore museum-grade 300 GSM anime posters, monochrome manga panels, and custom framed prints.
                </p>
                <button
                  type="button"
                  onClick={onClose}
                  className="glow-crimson bg-[#FF1838] hover:bg-[#E01130] text-white text-xs font-semibold px-6 py-3 rounded-full transition cursor-pointer"
                >
                  Explore Masterpieces
                </button>
              </div>
            ) : (
              cart.map((item) => (
                <div
                  key={item.cartItemId}
                  className="flex gap-3.5 p-3 bg-[#111118] rounded-2xl border border-white/[0.07]"
                >
                  <img
                    src={item.image}
                    alt={item.name}
                    className="w-20 h-24 object-cover rounded-xl bg-[#181822] shrink-0"
                  />
                  <div className="flex-1 min-w-0 flex flex-col justify-between">
                    <div>
                      <h4 className="font-display font-semibold text-sm text-[#F5F3F3] line-clamp-1">
                        {item.name}
                      </h4>
                      <div className="text-[11px] text-[#A5A1A5] space-y-0.5 mt-1">
                        <p>
                          Size: <span className="text-[#F5F3F3] font-medium">{item.size}</span>
                        </p>
                        <p className="truncate">
                          Finish: <span className="text-[#F5F3F3] font-medium">{item.finish}</span>
                        </p>
                        {item.frame && item.frame !== 'none' && (
                          <p className="truncate">
                            Frame: <span className="text-[#F5F3F3] font-medium">{item.frame}</span>
                          </p>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center justify-between mt-3">
                      <div className="flex items-center border border-white/12 rounded-lg overflow-hidden bg-[#08080C]">
                        <button
                          type="button"
                          onClick={() => onUpdateQuantity(item.cartItemId, Math.max(1, item.quantity - 1))}
                          className="px-2.5 py-1 text-xs text-[#A5A1A5] hover:text-white cursor-pointer"
                        >
                          −
                        </button>
                        <span className="px-2.5 font-mono-num text-xs font-bold">{item.quantity}</span>
                        <button
                          type="button"
                          onClick={() => onUpdateQuantity(item.cartItemId, item.quantity + 1)}
                          className="px-2.5 py-1 text-xs text-[#A5A1A5] hover:text-white cursor-pointer"
                        >
                          +
                        </button>
                      </div>

                      <span className="font-mono-num font-bold text-sm text-[#F5F3F3]">
                        ₹{item.price * item.quantity}
                      </span>

                      <button
                        type="button"
                        onClick={() => onRemoveItem(item.cartItemId)}
                        className="text-[#A5A1A5] hover:text-[#FF1838] transition cursor-pointer"
                        title="Remove"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>

          {/* Summary & Checkout */}
          {cart.length > 0 && (
            <div className="p-5 bg-[#0E0E15] border-t border-white/[0.08] space-y-4">
              {/* Promo Code */}
              <div className="space-y-2">
                <div className="flex gap-2">
                  <div className="relative flex-1">
                    <Tag className="absolute left-3 top-2.5 w-4 h-4 text-[#A5A1A5]" />
                    <input
                      type="text"
                      placeholder="Promo code (e.g. WALTIER10)"
                      value={couponInput}
                      onChange={(e) => setCouponInput(e.target.value)}
                      className="w-full bg-[#07070A] border border-white/10 focus:border-[#FF1838] rounded-xl pl-9 pr-3 py-2 text-xs text-[#F5F3F3] uppercase placeholder:normal-case focus:outline-none"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={() => handleApplyCoupon()}
                    disabled={validatingCoupon}
                    className="bg-[#1C1C26] hover:bg-[#FF1838] text-white text-xs font-semibold px-4 py-2 rounded-xl transition cursor-pointer disabled:opacity-50"
                  >
                    {validatingCoupon ? 'Checking…' : 'Apply'}
                  </button>
                </div>

                {couponError && <p className="text-xs text-[#FF5368]">{couponError}</p>}
                {appliedCoupon && (
                  <div className="flex items-center justify-between text-xs bg-[#FF1838]/12 text-[#FF5368] p-2.5 rounded-xl border border-[#FF1838]/35">
                    <span className="flex items-center gap-1.5 font-medium">
                      <Check className="w-3.5 h-3.5" /> {appliedCoupon.code} ({appliedCoupon.discountPercent}% OFF)
                    </span>
                    <button
                      type="button"
                      onClick={() => setAppliedCoupon(null)}
                      className="underline hover:text-white cursor-pointer"
                    >
                      Remove
                    </button>
                  </div>
                )}

              </div>

              {/* Totals */}
              <div className="space-y-1.5 text-xs text-[#A5A1A5] pt-2 border-t border-white/[0.07]">
                <div className="flex justify-between">
                  <span>Subtotal</span>
                  <span className="font-mono-num text-[#F5F3F3]">₹{subtotal}</span>
                </div>
                {discountAmount > 0 && (
                  <div className="flex justify-between text-[#FF5368]">
                    <span>Discount ({appliedCoupon?.code})</span>
                    <span className="font-mono-num">−₹{discountAmount}</span>
                  </div>
                )}
                <div className="flex justify-between">
                  <span>Shipping</span>
                  <span className="font-mono-num">
                    {shippingCharge === 0 ? (
                      <strong className="text-emerald-400">FREE</strong>
                    ) : (
                      `₹${shippingCharge}`
                    )}
                  </span>
                </div>
                <div className="flex justify-between text-sm font-bold text-[#F5F3F3] pt-2 border-t border-white/[0.08]">
                  <span>Total</span>
                  <span className="font-mono-num text-lg text-[#FF5368]">₹{total}</span>
                </div>
              </div>

              <button
                type="button"
                onClick={() => {
                  onClose();
                  onProceedToCheckout();
                }}
                className="glow-crimson w-full bg-gradient-to-r from-[#FF1838] to-[#D6112C] hover:from-[#FF2C49] hover:to-[#FF1838] text-white py-3.5 rounded-xl font-display font-semibold text-sm flex items-center justify-center gap-2 transition cursor-pointer"
              >
                <span>Proceed to Secure Checkout</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
