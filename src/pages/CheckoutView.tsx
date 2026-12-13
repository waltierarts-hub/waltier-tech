import React, { useState, useEffect, useCallback } from 'react';
import { CartItem, Order, Coupon } from '../types';
import {
  ShieldCheck,
  Truck,
  CreditCard,
  CheckCircle2,
  ArrowRight,
  Lock,
  User,
  AlertCircle,
} from 'lucide-react';
import { apiCreateOrder, apiRazorpayCreateOrder, apiRazorpayVerify } from '../lib/api';

interface CheckoutViewProps {
  cart: CartItem[];
  appliedCoupon: Coupon | null;
  onOrderSuccess: (order: Order) => void;
  setCurrentView: (view: string) => void;
  user: any;
  freeShippingThreshold?: number;
}

export const CheckoutView: React.FC<CheckoutViewProps> = ({
  cart,
  appliedCoupon,
  onOrderSuccess,
  setCurrentView,
  user,
  freeShippingThreshold = 599,
}) => {
  const [name, setName] = useState(user?.name || '');
  const [email, setEmail] = useState(user?.email || '');
  const [phone, setPhone] = useState(user?.phone || '');
  const [street, setStreet] = useState(user?.addresses?.[0]?.street || '');
  const [city, setCity] = useState(user?.addresses?.[0]?.city || '');
  const [state, setState] = useState(user?.addresses?.[0]?.state || '');
  const [pincode, setPincode] = useState(user?.addresses?.[0]?.pincode || '');
  const [paymentMethod, setPaymentMethod] = useState<'razorpay' | 'cod'>('razorpay');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [completedOrder, setCompletedOrder] = useState<Order | null>(null);
  const [rzpScriptLoaded, setRzpScriptLoaded] = useState(false);

  // Load Razorpay checkout script when Razorpay is selected
  useEffect(() => {
    if (paymentMethod === 'razorpay' && !rzpScriptLoaded && typeof window !== 'undefined') {
      const script = document.createElement('script');
      script.src = 'https://checkout.razorpay.com/v1/checkout.js';
      script.async = true;
      script.onload = () => setRzpScriptLoaded(true);
      document.body.appendChild(script);
    }
  }, [paymentMethod, rzpScriptLoaded]);

  const subtotal = cart.reduce((sum, item) => sum + item.price * item.quantity, 0);
  const discountAmount = appliedCoupon ? Math.round((subtotal * appliedCoupon.discountPercent) / 100) : 0;
  const shippingCharge = subtotal >= freeShippingThreshold || subtotal === 0 ? 0 : 79;
  const total = Math.max(0, subtotal - discountAmount + shippingCharge);

  const handleCheckoutSubmit = useCallback(async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');

    if (!name || !email || !phone || !street || !city || !state || pincode.length !== 6) {
      setErrorMsg('Please fill in all shipping fields and a valid 6-digit Indian PIN code.');
      return;
    }

    const orderDetails = {
      customerName: name,
      email,
      phone,
      address: { street, city, state, pincode, country: 'India' },
      items: cart,
      subtotal,
      discount: discountAmount,
      shippingCharge,
      total,
      paymentMethod,
    };

    setLoading(true);
    try {
      if (paymentMethod === 'razorpay') {
        const rzp = (window as any).Razorpay;
        if (!rzp || !rzpScriptLoaded) {
          setErrorMsg('Razorpay is still loading. Please retry.');
          return;
        }
        const rzpRes = await apiRazorpayCreateOrder(total, `wlt_rcpt_${Date.now()}`);
        if (!rzpRes?.success || !rzpRes.order) throw new Error('Failed to create payment order');
        const options: any = {
          key: rzpRes.key,
          amount: rzpRes.order.amount,
          currency: rzpRes.order.currency,
          order_id: rzpRes.order.id,
          receipt: rzpRes.order.receipt,
          name: 'WALTIER Collectors',
          description: 'Archival poster order',
          theme: { color: '#FF1838' },
          prefill: { name, email, phone },
          notes: { order_items: JSON.stringify(cart) },
          handler: async (response: any) => {
            try {
              const verified = await apiRazorpayVerify(response.razorpay_payment_id, orderDetails);
              if (verified?.success && verified.order) {
                setCompletedOrder(verified.order);
                onOrderSuccess(verified.order);
              } else {
                setErrorMsg(verified?.message || 'Payment verification failed.');
              }
            } catch (err: any) {
              setErrorMsg(err?.message || 'Payment verification failed.');
            } finally {
              setLoading(false);
            }
          },
          modal: {
            ondismiss: () => {
              setLoading(false);
              setErrorMsg('Payment was cancelled.');
            },
          },
        };
        new rzp(options).open();
        return;
      }

      // COD: direct order creation (stock decremented server-side)
      const order = await apiCreateOrder(orderDetails, paymentMethod);
      setCompletedOrder(order);
      onOrderSuccess(order);
    } catch (err: any) {
      setErrorMsg(err?.message || 'Unable to complete checkout. Please retry.');
    } finally {
      if (paymentMethod !== 'razorpay') setLoading(false);
    }
  }, [
    cart, name, email, phone, street, city, state, pincode, subtotal, discountAmount,
    shippingCharge, total, paymentMethod, rzpScriptLoaded,
  ]);

  if (completedOrder) {
    return (
      <div className="bg-[#050507] min-h-screen">
        <div className="max-w-2xl mx-auto px-4 py-20 text-center space-y-6">
          <div className="w-20 h-20 bg-emerald-500/10 border border-emerald-500/35 text-emerald-400 rounded-full flex items-center justify-center mx-auto shadow-[0_0_40px_rgba(16,185,129,0.2)]">
            <CheckCircle2 className="w-10 h-10" />
          </div>
          <div className="space-y-2">
            <span className="text-xs font-bold tracking-[0.22em] text-[#FF1838] uppercase">
              WALTIER Order Confirmed
            </span>
            <h1 className="font-display font-extrabold text-3xl sm:text-4xl text-[#F5F3F3]">
              Thank You for Your Order!
            </h1>
            <p className="text-sm text-[#A5A1A5]">
              Order Reference: <strong className="font-mono-num text-[#F5F3F3]">{completedOrder.id}</strong>
            </p>
          </div>

          <div className="bg-[#0E0E14] border border-white/[0.08] p-6 rounded-2xl text-left space-y-4">
            <h3 className="font-display font-bold text-xs text-[#FF5368] uppercase tracking-[0.18em] border-b border-white/[0.08] pb-3">
              Shipping &amp; Shiprocket Dispatch Details
            </h3>
            <div className="text-xs space-y-2 text-[#A5A1A5]">
              <p>
                Recipient: <strong className="text-[#F5F3F3]">{completedOrder.customerName}</strong> ({completedOrder.phone})
              </p>
              <p>
                Address:{' '}
                <strong className="text-[#F5F3F3]">
                  {completedOrder.address.street}, {completedOrder.address.city}, {completedOrder.address.state} – {completedOrder.address.pincode}
                </strong>
              </p>
              <p>
                Shiprocket AWB: <strong className="font-mono-num text-[#F5F3F3]">{completedOrder.shiprocketAwb}</strong>
              </p>
              <p>
                Estimated Delivery: <strong className="text-emerald-400">3–5 Business Days</strong>
              </p>
            </div>
          </div>

          <div className="flex flex-wrap gap-3 justify-center pt-4">
            <button
              type="button"
              onClick={() => setCurrentView('track')}
              className="glow-crimson bg-[#FF1838] hover:bg-[#E01130] text-white px-8 py-3.5 rounded-full font-display font-semibold text-sm transition cursor-pointer"
            >
              Track Order Status
            </button>
            <button
              type="button"
              onClick={() => setCurrentView('shop')}
              className="bg-[#12121B] hover:bg-[#1B1B28] text-[#F5F3F3] border border-white/12 px-8 py-3.5 rounded-full font-display font-semibold text-sm transition cursor-pointer"
            >
              Continue Exploring
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (cart.length === 0) {
    return (
      <div className="bg-[#050507] min-h-[70vh] flex items-center justify-center px-4">
        <div className="max-w-md text-center space-y-4">
          <h2 className="font-display font-bold text-2xl text-[#F5F3F3]">Your Bag is Empty</h2>
          <p className="text-xs sm:text-sm text-[#A5A1A5]">
            Add archival posters or custom prints to your bag before checking out.
          </p>
          <button
            type="button"
            onClick={() => setCurrentView('shop')}
            className="glow-crimson bg-[#FF1838] hover:bg-[#E01130] text-white text-xs font-semibold px-7 py-3 rounded-full transition cursor-pointer"
          >
            Explore WALTIER Shop
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-[#050507] min-h-screen">
      <div className="max-w-[1380px] mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="mb-8">
          <span className="text-[11px] font-bold tracking-[0.22em] text-[#FF1838] uppercase">
            ENCRYPTED CHECKOUT
          </span>
          <h1 className="font-display font-extrabold text-3xl sm:text-4xl text-[#F5F3F3] mt-1">
            Complete Your Order
          </h1>
        </div>

        {errorMsg && (
          <div className="mb-6 p-4 rounded-2xl bg-[#FF1838]/12 border border-[#FF1838]/40 text-xs text-[#FF5368] flex items-center gap-2.5">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}

        <form onSubmit={handleCheckoutSubmit} className="grid grid-cols-1 lg:grid-cols-12 gap-10">
          {/* Left Form */}
          <div className="lg:col-span-7 space-y-6">
            <div className="bg-[#0E0E14] border border-white/[0.08] p-6 sm:p-8 rounded-3xl space-y-5">
              <div className="flex items-center gap-2.5 border-b border-white/[0.08] pb-4">
                <User className="w-5 h-5 text-[#FF1838]" />
                <h2 className="font-display font-bold text-lg text-[#F5F3F3]">1. Contact Details</h2>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-[#A5A1A5] mb-1.5">Full Name *</label>
                  <input
                    type="text"
                    required
                    placeholder="Aarav Kulkarni"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="w-full bg-[#08080C] border border-white/10 focus:border-[#FF1838] rounded-xl px-4 py-3 text-xs text-[#F5F3F3] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#A5A1A5] mb-1.5">Phone Number *</label>
                  <input
                    type="tel"
                    required
                    placeholder="+91 98765 43210"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    className="w-full bg-[#08080C] border border-white/10 focus:border-[#FF1838] rounded-xl px-4 py-3 text-xs text-[#F5F3F3] focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-[#A5A1A5] mb-1.5">Email Address *</label>
                <input
                  type="email"
                  required
                  placeholder="collector@example.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full bg-[#08080C] border border-white/10 focus:border-[#FF1838] rounded-xl px-4 py-3 text-xs text-[#F5F3F3] focus:outline-none"
                />
              </div>
            </div>

            <div className="bg-[#0E0E14] border border-white/[0.08] p-6 sm:p-8 rounded-3xl space-y-5">
              <div className="flex items-center gap-2.5 border-b border-white/[0.08] pb-4">
                <Truck className="w-5 h-5 text-[#FF1838]" />
                <h2 className="font-display font-bold text-lg text-[#F5F3F3]">2. Pan-India Delivery Address</h2>
              </div>

              <div>
                <label className="block text-xs font-medium text-[#A5A1A5] mb-1.5">Street Address &amp; Landmark *</label>
                <input
                  type="text"
                  required
                  placeholder="House No, Apartment, Street Name"
                  value={street}
                  onChange={(e) => setStreet(e.target.value)}
                  className="w-full bg-[#08080C] border border-white/10 focus:border-[#FF1838] rounded-xl px-4 py-3 text-xs text-[#F5F3F3] focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-medium text-[#A5A1A5] mb-1.5">City *</label>
                  <input
                    type="text"
                    required
                    placeholder="Bengaluru"
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    className="w-full bg-[#08080C] border border-white/10 focus:border-[#FF1838] rounded-xl px-4 py-3 text-xs text-[#F5F3F3] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#A5A1A5] mb-1.5">State *</label>
                  <input
                    type="text"
                    required
                    placeholder="Karnataka"
                    value={state}
                    onChange={(e) => setState(e.target.value)}
                    className="w-full bg-[#08080C] border border-white/10 focus:border-[#FF1838] rounded-xl px-4 py-3 text-xs text-[#F5F3F3] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#A5A1A5] mb-1.5">PIN Code *</label>
                  <input
                    type="text"
                    maxLength={6}
                    required
                    placeholder="560001"
                    value={pincode}
                    onChange={(e) => setPincode(e.target.value.replace(/\D/g, ''))}
                    className="w-full bg-[#08080C] border border-white/10 focus:border-[#FF1838] rounded-xl px-4 py-3 text-xs font-mono-num text-[#F5F3F3] focus:outline-none"
                  />
                </div>
              </div>
            </div>

            <div className="bg-[#0E0E14] border border-white/[0.08] p-6 sm:p-8 rounded-3xl space-y-5">
              <div className="flex items-center gap-2.5 border-b border-white/[0.08] pb-4">
                <Lock className="w-5 h-5 text-[#FF1838]" />
                <h2 className="font-display font-bold text-lg text-[#F5F3F3]">3. Payment Method</h2>
              </div>

              <div className="space-y-3">
                <label
                  onClick={() => setPaymentMethod('razorpay')}
                  className={`flex items-center justify-between p-4 rounded-2xl border cursor-pointer transition ${
                    paymentMethod === 'razorpay'
                      ? 'bg-[#FF1838]/12 border-[#FF1838]'
                      : 'bg-[#08080C] border-white/10'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <input
                      type="radio"
                      checked={paymentMethod === 'razorpay'}
                      onChange={() => setPaymentMethod('razorpay')}
                      className="accent-[#FF1838]"
                    />
                    <div>
                      <p className="font-display font-semibold text-sm text-[#F5F3F3]">
                        Razorpay Secure (UPI, GPay, Cards, Netbanking)
                      </p>
                      <p className="text-xs text-[#A5A1A5]">Instant confirmation &amp; 256-bit encryption</p>
                    </div>
                  </div>
                  <CreditCard className="w-5 h-5 text-[#FF1838]" />
                </label>

                <label
                  onClick={() => setPaymentMethod('cod')}
                  className={`flex items-center justify-between p-4 rounded-2xl border cursor-pointer transition ${
                    paymentMethod === 'cod'
                      ? 'bg-[#FF1838]/12 border-[#FF1838]'
                      : 'bg-[#08080C] border-white/10'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <input
                      type="radio"
                      checked={paymentMethod === 'cod'}
                      onChange={() => setPaymentMethod('cod')}
                      className="accent-[#FF1838]"
                    />
                    <div>
                      <p className="font-display font-semibold text-sm text-[#F5F3F3]">
                        Cash on Delivery (COD)
                      </p>
                      <p className="text-xs text-[#A5A1A5]">Pay in cash or UPI upon delivery</p>
                    </div>
                  </div>
                  <Truck className="w-5 h-5 text-[#A5A1A5]" />
                </label>
              </div>
            </div>
          </div>

          {/* Right Order Summary */}
          <div className="lg:col-span-5">
            <div className="bg-[#0E0E14] border border-white/[0.08] p-6 sm:p-8 rounded-3xl space-y-6 lg:sticky lg:top-24">
              <h3 className="font-display font-bold text-lg text-[#F5F3F3] border-b border-white/[0.08] pb-4">
                Order Summary ({cart.reduce((a, c) => a + c.quantity, 0)} items)
              </h3>

              <div className="space-y-3.5 max-h-72 overflow-y-auto pr-1">
                {cart.map((item) => (
                  <div key={item.cartItemId} className="flex items-center gap-3 text-xs">
                    <img
                      src={item.image}
                      alt={item.name}
                      className="w-12 h-16 object-cover rounded-lg bg-[#161620] shrink-0"
                    />
                    <div className="flex-1 min-w-0">
                      <p className="font-semibold text-[#F5F3F3] truncate">{item.name}</p>
                      <p className="text-[#A5A1A5] mt-0.5">
                        Qty: {item.quantity} · {item.size}
                        {item.frame ? ` · Framed` : ''}
                      </p>
                    </div>
                    <span className="font-mono-num font-bold text-[#F5F3F3]">
                      ₹{item.price * item.quantity}
                    </span>
                  </div>
                ))}
              </div>

              <div className="space-y-2 pt-4 border-t border-white/[0.08] text-xs text-[#A5A1A5]">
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
                  <span>Shiprocket Express</span>
                  <span className="font-mono-num">
                    {shippingCharge === 0 ? (
                      <strong className="text-emerald-400">FREE</strong>
                    ) : (
                      `₹${shippingCharge}`
                    )}
                  </span>
                </div>
                <div className="flex justify-between text-base font-bold text-[#F5F3F3] pt-3 border-t border-white/[0.08]">
                  <span>Total Payable</span>
                  <span className="font-mono-num text-xl text-[#FF5368]">₹{total}</span>
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="glow-crimson w-full bg-gradient-to-r from-[#FF1838] to-[#D6112C] hover:from-[#FF2C49] hover:to-[#FF1838] disabled:opacity-50 text-white py-4 rounded-xl font-display font-semibold text-sm flex items-center justify-center gap-2 transition cursor-pointer"
              >
                <span>{loading ? 'Processing Secure Payment...' : `Pay ₹${total} & Place Order`}</span>
                <ArrowRight className="w-4 h-4" />
              </button>

              <div className="flex items-center justify-center gap-2 text-[11px] text-[#A5A1A5]">
                <ShieldCheck className="w-4 h-4 text-emerald-400" />
                <span>Razorpay 256-Bit Encrypted Checkout · Pan-India Delivery</span>
              </div>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};
