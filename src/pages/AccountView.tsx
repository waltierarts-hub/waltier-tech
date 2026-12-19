import React, { useState, useEffect, useCallback } from 'react';
import { CartItem, Order } from '../types';
import {
  MapPin, Package, LogOut, ShieldCheck, ArrowRight, Download,
  Plus, Trash2, Edit3, CheckCircle, Loader2, X, RotateCw,
} from 'lucide-react';
import { useToast } from '../components/Toast';
import {
  apiGetInvoice, apiGetAddresses, apiAddAddress, apiUpdateAddress,
  apiDeleteAddress, apiSetDefaultAddress, apiCancelOrder, apiSyncCart,
} from '../lib/api';

interface AccountViewProps {
  user: any;
  onLogout: () => void;
  orders: Order[];
  setCurrentView: (view: string) => void;
  setCart: (items: CartItem[]) => void;
}

export const AccountView: React.FC<AccountViewProps> = ({
  user,
  onLogout,
  orders,
  setCurrentView,
  setCart,
}) => {
  const { toast, success, error } = useToast();
  const [dlOrderId, setDlOrderId] = useState<string | null>(null);
  const [dlError, setDlError] = useState('');

  // Address book state
  const [addresses, setAddresses] = useState<any[]>(user?.addresses || []);
  const [addressesLoaded, setAddressesLoaded] = useState(false);
  const [addMode, setAddMode] = useState(false);
  const [editId, setEditId] = useState<string | null>(null);
  const [addrForm, setAddrForm] = useState({
    street: '', city: '', state: '', pincode: '', country: 'India', isDefault: false,
  });
  const [savingAddr, setSavingAddr] = useState<string | null>(''); // addressId being saved/deleted

  useEffect(() => {
    if (user) {
      loadAddresses();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user]);

  const loadAddresses = useCallback(async () => {
    if (!user) return;
    try {
      const addr = await apiGetAddresses();
      setAddresses(addr);
    } catch {
      // fall back to addresses already in user object
      setAddresses(user.addresses || []);
    } finally {
      setAddressesLoaded(true);
    }
  }, [user]);

  const resetForm = useCallback(() => {
    setAddrForm({ street: '', city: '', state: '', pincode: '', country: 'India', isDefault: false });
    setEditId(null);
    setAddMode(false);
  }, []);

  const handleSaveAddress = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setSavingAddr('save');
    try {
      if (editId) {
        await apiUpdateAddress(editId, addrForm);
        toast('Address updated', { type: 'success' });
      } else {
        await apiAddAddress(addrForm);
        toast('Address added', { type: 'success' });
      }
      const updated = await apiGetAddresses();
      setAddresses(updated);
      resetForm();
    } catch (err: any) {
      toast('Address save failed', { type: 'error', description: err?.message });
    } finally {
      setSavingAddr(null);
    }
  };

  const handleDeleteAddress = async (addressId: string) => {
    if (!window.confirm('Remove this address?')) return;
    setSavingAddr(addressId);
    try {
      const updated = await apiDeleteAddress(addressId);
      setAddresses(updated);
      toast('Address removed', { type: 'success' });
    } catch (err: any) {
      toast('Remove failed', { type: 'error', description: err?.message });
    } finally {
      setSavingAddr(null);
    }
  };

  const handleSetDefault = async (addressId: string) => {
    setSavingAddr(addressId);
    try {
      const updated = await apiSetDefaultAddress(addressId);
      setAddresses(updated);
      toast('Default address updated', { type: 'success' });
    } catch (err: any) {
      toast('Failed to set default', { type: 'error', description: err?.message });
    } finally {
      setSavingAddr(null);
    }
  };

  const handleCancelOrder = async (orderId: string) => {
    if (!window.confirm('Cancel this order? Paid amount will be refunded as per policy.')) return;
    try {
      await apiCancelOrder(orderId);
      toast('Order cancelled', { type: 'success', description: 'Stock has been restored.' });
      const idx = orders.findIndex((o) => o.id === orderId);
      if (idx > -1) {
        const next = [...orders];
        next[idx] = { ...next[idx], orderStatus: 'Cancelled' };
        // Parent re-fetches orders too; this is optimistic.
      }
    } catch (err: any) {
      toast('Cancel failed', { type: 'error', description: err?.message });
    }
  };

  const handleReorder = async (order: Order) => {
    try {
      const synced = await apiSyncCart(order.items);
      setCart(synced);
      setCurrentView('checkout');
    } catch (err: any) {
      toast('Reorder failed', { type: 'error', description: err?.message });
    }
  };

  const cancelableStatuses: Order['orderStatus'][] = ['Processing', 'Printing & Packed'];

  const downloadInvoice = async (orderId: string) => {
    setDlOrderId(orderId);
    setDlError('');
    try {
      const blob = await apiGetInvoice(orderId);
      if (!blob) throw new Error('Invoice not available');
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `waltier-invoice-${orderId}.pdf`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    } catch (err: any) {
      setDlError(err?.message || 'Invoice download failed');
      toast('Invoice download failed', { type: 'error', description: err?.message });
    } finally {
      setDlOrderId(null);
    }
  };

  if (!user) {
    return (
      <div className="bg-[#050507] min-h-[70vh] flex items-center justify-center px-4">
        <div className="max-w-md text-center space-y-4">
          <h2 className="font-display font-bold text-2xl text-[#F5F3F3]">Sign In Required</h2>
          <p className="text-xs sm:text-sm text-[#A5A1A5]">
            Access your WALTIER collector profile, saved addresses, and Shiprocket order history.
          </p>
          <button
            type="button"
            onClick={() => setCurrentView('home')}
            className="glow-crimson bg-[#FF1838] hover:bg-[#E01130] text-white text-xs font-semibold px-7 py-3 rounded-full transition cursor-pointer"
          >
            Return Home
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-[#050507] min-h-screen">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-10">
        {/* Profile Header */}
        <div className="bg-[#0E0E14] border border-white/[0.08] p-6 sm:p-8 rounded-3xl flex flex-col md:flex-row items-center justify-between gap-6">
          <div className="flex items-center gap-4">
            <div className="w-16 h-16 rounded-full bg-gradient-to-br from-[#FF1838] to-[#990D21] text-white flex items-center justify-center font-display font-bold text-2xl shadow-[0_0_24px_rgba(255,24,56,0.45)]">
              {user.name.charAt(0)}
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="font-display font-bold text-2xl text-[#F5F3F3]">{user.name}</h1>
                {user.role === 'admin' && (
                  <span className="bg-[#FF1838] text-white text-[10px] font-bold px-2.5 py-0.5 rounded-full uppercase">
                    Admin
                  </span>
                )}
              </div>
              <p className="text-xs text-[#A5A1A5] mt-1">
                {user.email} · {user.phone}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            {user.role === 'admin' && (
              <button
                type="button"
                onClick={() => setCurrentView('admin')}
                className="glow-crimson bg-[#FF1838] hover:bg-[#E01130] text-white text-xs font-semibold px-5 py-2.5 rounded-full transition flex items-center gap-2 cursor-pointer"
              >
                <ShieldCheck className="w-4 h-4" /> Admin Console
              </button>
            )}
            <button
              type="button"
              onClick={onLogout}
              className="bg-[#151520] hover:bg-[#1E1E2C] text-[#A5A1A5] hover:text-[#F5F3F3] text-xs font-semibold px-5 py-2.5 rounded-full transition flex items-center gap-2 border border-white/10 cursor-pointer"
            >
              <LogOut className="w-4 h-4" /> Sign Out
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          {/* Addresses */}
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-display font-bold text-base text-[#F5F3F3] flex items-center gap-2">
                <MapPin className="w-4 h-4 text-[#FF1838]" /> Saved Addresses
              </h3>
              <button
                type="button"
                onClick={() => { setAddMode(true); setEditId(null); resetForm(); }}
                className="text-[#FF5368] text-xs font-semibold hover:text-[#FF1838] flex items-center gap-1 cursor-pointer"
              >
                <Plus className="w-3 h-3" /> Add Address
              </button>
            </div>

            {addMode && (
              <form onSubmit={handleSaveAddress} className="space-y-3 mt-3">
                <div className="space-y-2">
                  <label className="text-[10px] text-[#A5A1A5] uppercase tracking-wider font-semibold">Street</label>
                  <input
                    className="w-full bg-[#08080C] border border-white/10 rounded-xl px-3 py-2 text-[11px] text-[#F5F3F3] focus:border-[#FF1838] outline-none transition"
                    value={addrForm.street}
                    onChange={(e) => setAddrForm({ ...addrForm, street: e.target.value })}
                    placeholder="House no, building, area"
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-2">
                    <label className="text-[10px] text-[#A5A1A5] uppercase tracking-wider font-semibold">City</label>
                    <input
                      className="w-full bg-[#08080C] border border-white/10 rounded-xl px-3 py-2 text-[11px] text-[#F5F3F3] focus:border-[#FF1838] outline-none transition"
                      value={addrForm.city}
                      onChange={(e) => setAddrForm({ ...addrForm, city: e.target.value })}
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-[10px] text-[#A5A1A5] uppercase tracking-wider font-semibold">State</label>
                    <input
                      className="w-full bg-[#08080C] border border-white/10 rounded-xl px-3 py-2 text-[11px] text-[#F5F3F3] focus:border-[#FF1838] outline-none transition"
                      value={addrForm.state}
                      onChange={(e) => setAddrForm({ ...addrForm, state: e.target.value })}
                    />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-2">
                    <label className="text-[10px] text-[#A5A1A5] uppercase tracking-wider font-semibold">Pincode</label>
                    <input
                      className="w-full bg-[#08080C] border border-white/10 rounded-xl px-3 py-2 text-[11px] text-[#F5F3F3] focus:border-[#FF1838] outline-none transition"
                      value={addrForm.pincode}
                      onChange={(e) => setAddrForm({ ...addrForm, pincode: e.target.value })}
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-[10px] text-[#A5A1A5] uppercase tracking-wider font-semibold">Country</label>
                    <input
                      className="w-full bg-[#08080C] border border-white/10 rounded-xl px-3 py-2 text-[11px] text-[#F5F3F3] focus:border-[#FF1838] outline-none transition"
                      value={addrForm.country}
                      onChange={(e) => setAddrForm({ ...addrForm, country: e.target.value })}
                    />
                  </div>
                </div>
                <label className="flex items-center gap-2 cursor-pointer text-[10px] text-[#A5A1A5] select-none">
                  <input
                    type="checkbox"
                    className="w-4 h-4 rounded border-white/10 bg-[#08080C] text-[#FF1838] focus:ring-[#FF1838] accent-[#FF1838]"
                    checked={addrForm.isDefault}
                    onChange={(e) => setAddrForm({ ...addrForm, isDefault: e.target.checked })}
                  />
                  Set as default address
                </label>
                <div className="flex gap-2 pt-2">
                  <button
                    type="submit"
                    disabled={savingAddr === 'save'}
                    className="glow-crimson flex-1 bg-[#FF1838] hover:bg-[#E01130] text-white text-[10px] font-semibold px-4 py-2 rounded-xl transition cursor-pointer disabled:opacity-50"
                  >
                    {savingAddr === 'save' ? <Loader2 className="w-3 h-3" /> : (editId ? 'Save' : 'Add Address')}
                  </button>
                  <button
                    type="button"
                    onClick={resetForm}
                    className="flex-1 bg-[#151520] hover:bg-[#1E1E2C] border border-white/10 text-[10px] text-[#A5A1A5] font-semibold px-4 py-2 rounded-xl transition cursor-pointer"
                  >
                    Cancel
                  </button>
                </div>
              </form>
            )}

            <div className="space-y-3">
              {addresses.length === 0 && addressesLoaded && (
                <div className="bg-[#0E0E14] border border-white/[0.08] p-6 rounded-2xl text-center text-xs text-[#A5A1A5]">
                  No saved addresses. Add one to speed up checkout.
                </div>
              )}
              {addresses.map((addr) => (
                <div
                  key={addr.id}
                  className="bg-[#0E0E14] border border-white/[0.08] p-4 rounded-2xl text-xs space-y-1"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      {addr.isDefault && (
                        <span className="bg-emerald-500/10 border border-emerald-500/25 text-emerald-400 text-[10px] px-2.5 py-0.5 rounded-full font-semibold">
                          <CheckCircle className="w-3 h-3" /> Default
                        </span>
                      )}
                    </div>
                    <div className="flex gap-1">
                      {!editId && (
                        <>
                          <button
                            type="button"
                            onClick={() => { setEditId(addr.id); setAddrForm(addr); setAddMode(true); }}
                            className="p-1.5 text-[#A5A1A5] hover:text-[#F5F3F3] transition"
                            title="Edit"
                          >
                            <Edit3 className="w-3 h-3" />
                          </button>
                          <button
                            type="button"
                            onClick={(e) => { e.stopPropagation(); handleDeleteAddress(addr.id); }}
                            disabled={savingAddr === addr.id}
                            className="p-1.5 text-[#A5A1A5] hover:text-[#FF1838] transition disabled:opacity-50"
                            title="Delete"
                          >
                            <Trash2 className="w-3 h-3" />
                          </button>
                        </>
                      )}
                      {!addr.isDefault && !editId && (
                        <button
                          type="button"
                          onClick={(e) => { e.stopPropagation(); handleSetDefault(addr.id); }}
                          disabled={savingAddr === addr.id}
                          className="p-1.5 text-[#FF5368] hover:text-[#FF1838] transition disabled:opacity-50"
                          title="Set default"
                        >
                          <CheckCircle className="w-3 h-3" />
                        </button>
                      )}
                    </div>
                  </div>
                  <p className="font-semibold text-[#F5F3F3]">{addr.street}</p>
                  <p className="text-[#A5A1A5]">
                    {addr.city}, {addr.state} – {addr.pincode}
                  </p>
                  {addr.country && addr.country !== 'India' && (
                    <p className="text-[10px] text-[#6B7280]">{addr.country}</p>
                  )}
                </div>
              ))}
            </div>
          </div>

          {/* Orders */}
          <div className="md:col-span-2 space-y-4">
            <h3 className="font-display font-bold text-base text-[#F5F3F3] flex items-center gap-2">
              <Package className="w-4 h-4 text-[#FF1838]" /> Order History ({orders.length})
            </h3>

            {orders.length === 0 ? (
              <div className="bg-[#0E0E14] border border-white/[0.08] p-8 rounded-2xl text-center space-y-2 text-xs text-[#A5A1A5]">
                <p>You haven&apos;t placed any WALTIER orders yet.</p>
                <button
                  type="button"
                  onClick={() => setCurrentView('shop')}
                  className="text-[#FF5368] font-semibold underline hover:text-white cursor-pointer"
                >
                  Explore Masterpieces
                </button>
              </div>
            ) : (
              <div className="space-y-4">
                {orders.map((o) => (
                  <div key={o.id} className="bg-[#0E0E14] border border-white/[0.08] p-6 rounded-2xl space-y-4">
                    <div className="flex items-center justify-between text-xs border-b border-white/[0.08] pb-3">
                      <div>
                        <span className="font-mono-num font-bold text-[#F5F3F3]">Order #{o.id}</span>
                        <p className="text-[#A5A1A5] mt-0.5">
                          {new Date(o.createdAt || Date.now()).toLocaleDateString()}
                        </p>
                      </div>
                      <div className="text-right">
                        <span className={`px-2.5 py-1 rounded-full font-semibold ${
                          o.orderStatus === 'Cancelled'
                            ? 'bg-[#FF1838]/15 border border-[#FF1838]/35 text-[#FF5368]'
                            : o.orderStatus === 'Delivered'
                              ? 'bg-emerald-500/10 border border-emerald-500/25 text-emerald-400'
                              : 'bg-[#FF1838]/15 border border-[#FF1838]/35 text-[#FF5368]'
                        }`}>
                          {o.orderStatus}
                        </span>
                        <p className="font-mono-num font-bold text-[#F5F3F3] mt-1.5">₹{o.total}</p>
                      </div>
                    </div>

                    <div className="space-y-2">
                      {o.items.map((item, idx) => (
                        <div key={idx} className="flex items-center gap-3 text-xs">
                          <img
                            src={item.image}
                            alt={item.name}
                            className="w-10 h-12 object-cover rounded-lg bg-[#161622]"
                          />
                          <div className="flex-1 min-w-0">
                            <p className="font-medium text-[#F5F3F3] truncate">{item.name}</p>
                            <p className="text-[#A5A1A5]">
                              Size: {item.size} · Qty: {item.quantity}
                            </p>
                          </div>
                        </div>
                      ))}
                    </div>

                    <div className="pt-2 flex items-center gap-3 wrap">
                      <button
                        type="button"
                        onClick={() => setCurrentView('track')}
                        className="text-xs text-[#FF5368] hover:text-[#FF1838] flex items-center gap-1 font-semibold cursor-pointer"
                      >
                        Track Shipment <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                      {o.orderStatus !== 'Cancelled' && (
                        <button
                          type="button"
                          onClick={(e) => { e.stopPropagation(); handleReorder(o); }}
                          className="text-xs text-[#FF5368] hover:text-[#FF1838] flex items-center gap-1 font-semibold cursor-pointer"
                        >
                          <RotateCw className="w-3.5 h-3.5" /> Reorder
                        </button>
                      )}
                      {cancelableStatuses.includes(o.orderStatus as Order['orderStatus']) && (
                        <button
                          type="button"
                          onClick={(e) => { e.stopPropagation(); handleCancelOrder(o.id); }}
                          className="text-xs text-[#FF1838] hover:bg-[#FF1838]/10 flex items-center gap-1 font-semibold border border-[#FF1838]/30 rounded-full px-2.5 py-1 cursor-pointer transition"
                        >
                            <X className="w-3 h-3" /> Cancel Order
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => downloadInvoice(o.id)}
                        disabled={dlOrderId === o.id}
                        className={`text-xs font-semibold flex items-center gap-1 cursor-pointer transition ${
                          dlOrderId === o.id ? 'text-[#A5A1A5]' : 'text-[#FF5368] hover:text-[#FF1838]'
                        }`}
                      >
                        {dlOrderId === o.id ? <Loader2 className="w-3 h-3" /> : <Download className="w-3 h-3" />}
                        <span className="ml-0.5">Invoice</span>
                      </button>
                      {dlError && dlOrderId === o.id && (
                        <span className="text-[#FF5368] text-[10px] font-semibold ml-2">{dlError}</span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
