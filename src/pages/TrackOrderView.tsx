import React, { useState } from 'react';
import { Order } from '../types';
import { Search, CheckCircle2, Clock } from 'lucide-react';
import { apiTrackOrder } from '../lib/api';

interface TrackOrderViewProps {
  orders: Order[];
}

export const TrackOrderView: React.FC<TrackOrderViewProps> = ({ orders }) => {
  const [query, setQuery] = useState('');
  const [searchedOrder, setSearchedOrder] = useState<Order | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = query.trim();
    if (!trimmed) return;

    setLoading(true);
    setError('');

    // Check local orders first for immediate response
    const localMatch = orders.find(
      (o) =>
        o.id.toLowerCase() === trimmed.toLowerCase() ||
        o.orderNumber?.toLowerCase() === trimmed.toLowerCase() ||
        o.shiprocketAwb?.toLowerCase() === trimmed.toLowerCase()
    );
    if (localMatch) {
      setSearchedOrder(localMatch);
      setLoading(false);
      return;
    }

    try {
      const data = await apiTrackOrder(trimmed);
      if (data?.success && data.order) {
        setSearchedOrder(data.order);
      } else {
        setError('Order not found. Please verify your WALTIER Order ID (e.g. WLT-842910) or Shiprocket AWB.');
        setSearchedOrder(null);
      }
    } catch {
      setError('Unable to fetch tracking details right now. Please retry.');
    } finally {
      setLoading(false);
    }
  };

  const steps: Order['orderStatus'][] = [
    'Processing',
    'Printing & Packed',
    'Dispatched',
    'Out for Delivery',
    'Delivered',
  ];

  const getStepStatus = (currentStatus: string, stepName: string) => {
    const orderIndex = steps.indexOf(currentStatus as Order['orderStatus']);
    const stepIndex = steps.indexOf(stepName as Order['orderStatus']);
    if (orderIndex >= stepIndex) return 'completed';
    if (orderIndex === stepIndex - 1) return 'current';
    return 'upcoming';
  };

  return (
    <div className="bg-[#050507] min-h-screen">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-16 space-y-12">
        <div className="text-center space-y-3">
          <span className="text-[11px] font-bold tracking-[0.22em] text-[#FF1838] uppercase">
            SHIPROCKET LIVE TRACKING
          </span>
          <h1 className="font-display font-extrabold text-3xl sm:text-4xl text-[#F5F3F3]">
            Track Your WALTIER Order
          </h1>
          <p className="text-sm text-[#A5A1A5] max-w-lg mx-auto">
            Enter your Order ID (e.g. WLT-982142) or Shiprocket AWB number (SRWLT...) for real-time dispatch milestones.
          </p>
        </div>

        <form onSubmit={handleSearch} className="flex flex-col sm:flex-row gap-3 max-w-xl mx-auto">
          <div className="relative flex-1">
            <Search className="absolute left-4 top-3.5 w-4 h-4 text-[#A5A1A5]" />
            <input
              type="text"
              required
              placeholder="Enter Order ID or AWB (e.g. WLT-982142)"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              className="w-full bg-[#0E0E14] border border-white/12 focus:border-[#FF1838] rounded-xl pl-11 pr-4 py-3 text-xs font-mono-num text-[#F5F3F3] focus:outline-none"
            />
          </div>
          <button
            type="submit"
            disabled={loading}
            className="glow-crimson bg-[#FF1838] hover:bg-[#E01130] disabled:opacity-50 text-white px-7 py-3 rounded-xl font-display font-semibold text-xs transition whitespace-nowrap cursor-pointer"
          >
            {loading ? 'Searching...' : 'Track Order'}
          </button>
        </form>

        {error && <p className="text-center text-xs text-[#FF5368]">{error}</p>}

        {orders.length > 0 && !searchedOrder && (
          <div className="space-y-4 pt-2">
            <h3 className="font-display font-bold text-sm text-[#F5F3F3]">Your Recent Orders</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {orders.map((o) => (
                <button
                  key={o.id}
                  type="button"
                  onClick={() => setSearchedOrder(o)}
                  className="bg-[#0E0E14] border border-white/[0.08] hover:border-[#FF1838] p-4 rounded-2xl text-left cursor-pointer transition flex items-center justify-between"
                >
                  <div>
                    <p className="font-mono-num font-bold text-sm text-[#F5F3F3]">{o.id}</p>
                    <p className="text-xs text-[#A5A1A5] mt-0.5">
                      {o.items.length} items · ₹{o.total}
                    </p>
                  </div>
                  <span className="text-xs bg-[#FF1838]/15 border border-[#FF1838]/35 text-[#FF5368] px-3 py-1 rounded-full font-semibold">
                    {o.orderStatus}
                  </span>
                </button>
              ))}
            </div>
          </div>
        )}

        {searchedOrder && (
          <div className="bg-[#0E0E14] border border-white/[0.09] p-6 sm:p-8 rounded-3xl shadow-2xl space-y-8 animate-fadeIn">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-white/[0.08] pb-6">
              <div>
                <span className="font-mono-num text-xs text-[#FF5368] font-bold uppercase">
                  Order #{searchedOrder.id}
                </span>
                <h3 className="font-display font-bold text-xl text-[#F5F3F3] mt-1">
                  Status: {searchedOrder.orderStatus}
                </h3>
                <p className="text-xs text-[#A5A1A5] mt-1">
                  Shiprocket AWB:{' '}
                  <strong className="font-mono-num text-[#F5F3F3]">{searchedOrder.shiprocketAwb}</strong>
                </p>
              </div>
              <div className="text-left sm:text-right text-xs text-[#A5A1A5] space-y-1">
                <p>
                  Recipient: <strong className="text-[#F5F3F3]">{searchedOrder.customerName}</strong>
                </p>
                <p>
                  Destination:{' '}
                  <strong className="text-[#F5F3F3]">
                    {searchedOrder.address?.city || 'Bengaluru'}, {searchedOrder.address?.pincode || '560001'}
                  </strong>
                </p>
              </div>
            </div>

            <div className="space-y-5">
              <h4 className="font-display font-bold text-sm text-[#F5F3F3]">Delivery Timeline</h4>
              <div className="grid grid-cols-1 sm:grid-cols-5 gap-4">
                {steps.map((st, idx) => {
                  const status = getStepStatus(searchedOrder.orderStatus, st);
                  return (
                    <div key={idx} className="flex sm:flex-col items-center gap-3 sm:gap-2 text-left sm:text-center">
                      <div
                        className={`w-10 h-10 rounded-full flex items-center justify-center shrink-0 ${
                          status === 'completed'
                            ? 'bg-[#FF1838] text-white shadow-[0_0_18px_rgba(255,24,56,0.5)]'
                            : status === 'current'
                            ? 'bg-[#F5F3F3] text-[#050507] font-bold animate-pulse'
                            : 'bg-[#15151E] border border-white/10 text-[#A5A1A5]'
                        }`}
                      >
                        {status === 'completed' ? (
                          <CheckCircle2 className="w-5 h-5" />
                        ) : (
                          <Clock className="w-5 h-5" />
                        )}
                      </div>
                      <p className={`text-xs font-semibold ${status === 'upcoming' ? 'text-[#A5A1A5]' : 'text-[#F5F3F3]'}`}>
                        {st}
                      </p>
                    </div>
                  );
                })}
              </div>
            </div>

            {searchedOrder.items && searchedOrder.items.length > 0 && (
              <div className="pt-6 border-t border-white/[0.08] space-y-4">
                <h4 className="font-display font-bold text-sm text-[#F5F3F3]">Package Contents</h4>
                <div className="space-y-3">
                  {searchedOrder.items.map((item, i) => (
                    <div
                      key={i}
                      className="flex items-center gap-4 p-3 bg-[#08080C] rounded-2xl border border-white/[0.07]"
                    >
                      <img
                        src={item.image}
                        alt={item.name}
                        className="w-12 h-14 object-cover rounded-lg bg-[#14141D]"
                      />
                      <div className="flex-1 text-xs">
                        <p className="font-semibold text-[#F5F3F3]">{item.name}</p>
                        <p className="text-[#A5A1A5] mt-0.5">
                          Size: {item.size} · Qty: {item.quantity}
                        </p>
                      </div>
                      <span className="font-mono-num font-bold text-xs text-[#F5F3F3]">
                        ₹{item.price * item.quantity}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
