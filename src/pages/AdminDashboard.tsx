import React, { useState, useEffect, useCallback } from 'react';
import {
  Product,
  Order,
  Coupon,
  Review,
} from '../types';
import {
  apiAdminGetStats,
  apiAdminGetProducts,
  apiAdminCreateProduct,
  apiAdminUpdateProduct,
  apiAdminDeleteProduct,
  apiAdminGetOrders,
  apiAdminUpdateOrderStatus,
  apiAdminGetCoupons,
  apiAdminCreateCoupon,
  apiAdminUpdateCoupon,
  apiAdminDeleteCoupon,
  apiAdminGetUsers,
  apiAdminUpdateUserRole,
  apiAdminGetNewsletter,
  apiAdminGetReviews,
  apiAdminDeleteReview,
  apiAdminGetSettings,
  apiAdminUpdateSettings,
} from '../lib/api';
import { BRAND_ASSETS } from '../data/mockData';
import { useToast } from '../components/Toast';
import {
  BarChart3,
  Package,
  Users,
  DollarSign,
  Plus,
  Trash2,
  Truck,
  ShieldAlert,
  Settings,
  Check,
  Mail,
  FileText,
  Edit2,
  AlertCircle,
  Save,
} from 'lucide-react';

interface AdminDashboardProps {
  setCurrentView: (view: string) => void;
  user: any;
  onSettingsChange?: (value: number) => void;
}

const ORDER_STATUSES: Order['orderStatus'][] = [
  'Processing',
  'Printing & Packed',
  'Dispatched',
  'Out for Delivery',
  'Delivered',
  'Cancelled',
];

const ARTWORK_PRESETS = [
  { label: 'Blood Moon Wanderer', url: BRAND_ASSETS.heroBloodMoon },
  { label: 'Crimson Eclipse Ronin', url: BRAND_ASSETS.crimsonRonin },
  { label: 'Astral Void Sorcerer', url: BRAND_ASSETS.voidSorcerer },
  { label: 'Seinen Ink Blade', url: BRAND_ASSETS.seinenInkBlade },
  { label: 'Kyoto Torii Twilight', url: BRAND_ASSETS.toriiTwilight },
  { label: 'Dark Room Gallery', url: BRAND_ASSETS.darkRoomGallery },
];

export const AdminDashboard: React.FC<AdminDashboardProps> = ({
  setCurrentView,
  user,
  onSettingsChange,
}) => {
  const { error: toastError } = useToast();
  const [activeTab, setActiveTab] = useState<'overview' | 'products' | 'orders' | 'coupons' | 'users' | 'newsletter' | 'reviews' | 'settings'>('overview');

  // Data
  const [stats, setStats] = useState<any>({});
  const [products, setProducts] = useState<Product[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [coupons, setCoupons] = useState<Coupon[]>([]);
  const [usersList, setUsersList] = useState<any[]>([]);
  const [newsletterEmails, setNewsletterEmails] = useState<string[]>([]);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [settings, setSettings] = useState({ freeShippingThreshold: 599 });

  // Loading states
  const [loading, setLoading] = useState(false);

  // --- Products form state ---
  const [showAddModal, setShowAddModal] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newSeries, setNewSeries] = useState('');
  const [newPrice, setNewPrice] = useState('199');
  const [newImage, setNewImage] = useState(BRAND_ASSETS.crimsonRonin);
  const [newCategory, setNewCategory] = useState<Product['category']>('anime-posters');

  // --- Settings form state ---
  const [thresholdInput, setThresholdInput] = useState(String(settings.freeShippingThreshold || 599));
  const [savedNotice, setSavedNotice] = useState(false);

  // --- Coupons form state ---
  const [showCouponModal, setShowCouponModal] = useState(false);
  const [couponCode, setCouponCode] = useState('');
  const [couponPercent, setCouponPercent] = useState('10');
  const [couponMin, setCouponMin] = useState('0');
  const [couponDesc, setCouponDesc] = useState('');

  // Load all dashboard data
  const loadDashboard = useCallback(async () => {
    setLoading(true);
    try {
      const [statsRes, productsRes, ordersRes, couponsRes, usersRes, newsletterRes, reviewsRes, settingsRes] = await Promise.all([
        apiAdminGetStats().catch(() => ({})),
        apiAdminGetProducts().catch(() => [] as Product[]),
        apiAdminGetOrders().catch(() => [] as Order[]),
        apiAdminGetCoupons().catch(() => [] as Coupon[]),
        apiAdminGetUsers().catch(() => [] as any[]),
        apiAdminGetNewsletter().catch(() => ({ emails: [], count: 0 })),
        apiAdminGetReviews().catch(() => [] as Review[]),
        apiAdminGetSettings().catch(() => ({ freeShippingThreshold: 599 })),
      ]);
      setStats(statsRes);
      setProducts(productsRes);
      setOrders(ordersRes);
      setCoupons(couponsRes);
      setUsersList(usersRes);
      setNewsletterEmails(newsletterRes.emails);
      setReviews(reviewsRes);
      setSettings(settingsRes);
      setThresholdInput(String(settingsRes.freeShippingThreshold || 599));
    } catch {
      // Individual fallbacks already applied
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  if (user?.role !== 'admin') {
    return (
      <div className="bg-[#050507] min-h-[70vh] flex items-center justify-center px-4">
        <div className="max-w-md text-center space-y-4">
          <ShieldAlert className="w-12 h-12 text-[#FF1838] mx-auto" />
          <h2 className="font-display font-bold text-2xl text-[#F5F3F3]">Admin Access Restricted</h2>
          <p className="text-xs sm:text-sm text-[#A5A1A5]">
            Sign in using the WALTIER Admin demo option in the account modal to manage inventory, orders, coupons, customers, and store rules.
          </p>
          <button
            type="button"
            onClick={() => setCurrentView('home')}
            className="glow-crimson bg-[#FF1838] text-white text-xs font-semibold px-7 py-3 rounded-full cursor-pointer"
          >
            Return Home
          </button>
        </div>
      </div>
    );
  }

  const totalRevenue = stats.totalRevenue || 0;
  const totalOrdersCount = stats.totalOrders || 0;

  /* ------------------------------------------------- Products ------------------------------------------------- */
  const handleAddProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    const numericPrice = Math.max(49, Number(newPrice) || 199);
    try {
      await apiAdminCreateProduct({
        name: newTitle,
        anime: newSeries || 'WALTIER Studio',
        category: newCategory,
        price: numericPrice,
        originalPrice: Math.round(numericPrice * 1.75),
        rating: 5.0,
        reviewsCount: 0,
        images: [newImage, BRAND_ASSETS.darkRoomGallery],
        description: 'Museum-grade 300 GSM archival cardstock art print crafted by WALTIER Studio.',
        features: ['300 GSM Art Card', 'Anti-Glare UV Matte Finish', 'Crush-Proof Tube'],
        inStock: true,
        tags: [newSeries || 'Studio', 'New Arrival'],
        sizes: [
          { name: 'A4', price: Math.max(99, numericPrice - 70), dimensions: '210 × 297 mm' },
          { name: 'A3', price: numericPrice, dimensions: '297 × 420 mm' },
          { name: 'A3+', price: numericPrice + 50, dimensions: '329 × 483 mm' },
        ],
        finishes: [{ id: 'matte', name: 'Museum Matte Laminate', priceExtra: 0 }],
        frames: [
          { id: 'none', name: 'Unframed Print Only', priceExtra: 0 },
          { id: 'black-wood', name: 'Matte Black Wood Frame', priceExtra: 399 },
        ],
      });
      setShowAddModal(false);
      setNewTitle('');
      setNewSeries('');
      setNewPrice('199');
      loadDashboard();
    } catch (err: any) {
      toastError(err?.message || 'Failed to add product');
    }
  };

  const handleUpdateProductPrice = async (id: string, nextPrice: number) => {
    if (Number.isNaN(nextPrice) || nextPrice < 49) return;
    try {
      await apiAdminUpdateProduct(id, { price: nextPrice });
      loadDashboard();
    } catch (err: any) {
      toastError(err?.message || 'Failed to update price');
    }
  };

  const handleDeleteProduct = async (id: string) => {
    if (!window.confirm('Delete this edition? This cannot be undone.')) return;
    try {
      await apiAdminDeleteProduct(id);
      loadDashboard();
    } catch (err: any) {
      toastError(err?.message || 'Failed to delete product');
    }
  };

  /* ------------------------------------------------- Orders ------------------------------------------------- */
  const handleOrderStatusChange = async (orderId: string, status: Order['orderStatus']) => {
    try {
      await apiAdminUpdateOrderStatus(orderId, status);
      loadDashboard();
    } catch (err: any) {
      toastError(err?.message || 'Failed to update order status');
    }
  };

  /* ------------------------------------------------- Coupons ------------------------------------------------- */
  const handleAddCoupon = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiAdminCreateCoupon({
        code: couponCode.trim().toUpperCase(),
        discountPercent: Number(couponPercent) || 0,
        minOrderAmount: Number(couponMin) || 0,
        description: couponDesc,
      });
      setShowCouponModal(false);
      setCouponCode('');
      setCouponPercent('10');
      setCouponMin('0');
      setCouponDesc('');
      loadDashboard();
    } catch (err: any) {
      toastError(err?.message || 'Failed to create coupon');
    }
  };

  const handleUpdateCoupon = async (code: string, updates: Partial<Coupon>) => {
    try {
      await apiAdminUpdateCoupon(code, updates);
      loadDashboard();
    } catch (err: any) {
      toastError(err?.message || 'Failed to update coupon');
    }
  };

  const handleDeleteCoupon = async (code: string) => {
    if (!window.confirm(`Delete coupon ${code}?`)) return;
    try {
      await apiAdminDeleteCoupon(code);
      loadDashboard();
    } catch (err: any) {
      toastError(err?.message || 'Failed to delete coupon');
    }
  };

  /* ------------------------------------------------- Users ------------------------------------------------- */
  const handleToggleUserRole = async (id: string, currentRole: string) => {
    const newRole: 'admin' | 'customer' = currentRole === 'admin' ? 'customer' : 'admin';
    try {
      await apiAdminUpdateUserRole(id, newRole);
      loadDashboard();
    } catch (err: any) {
      toastError(err?.message || 'Failed to update role');
    }
  };

  /* ------------------------------------------------- Reviews ------------------------------------------------- */
  const handleDeleteReview = async (id: string) => {
    if (!window.confirm('Delete this review?')) return;
    try {
      await apiAdminDeleteReview(id);
      loadDashboard();
    } catch (err: any) {
      toastError(err?.message || 'Failed to delete review');
    }
  };

  /* ------------------------------------------------- Settings ------------------------------------------------- */
  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = Math.max(0, parseInt(thresholdInput, 10) || 599);
    try {
      await apiAdminUpdateSettings('free_shipping_threshold', parsed);
      setSettings({ ...settings, freeShippingThreshold: parsed });
      onSettingsChange?.(parsed);
      setSavedNotice(true);
      setTimeout(() => setSavedNotice(false), 2000);
    } catch (err: any) {
      toastError(err?.message || 'Failed to save settings');
    }
  };

  const tabs = [
    { id: 'overview' as const, label: 'Overview', icon: BarChart3 },
    { id: 'products' as const, label: `Products (${products.length})`, icon: Package },
    { id: 'orders' as const, label: `Orders (${orders.length})`, icon: Truck },
    { id: 'coupons' as const, label: `Coupons (${coupons.length})`, icon: TagPlaceholder },
    { id: 'users' as const, label: `Customers (${usersList.filter((u: any) => u.role === 'customer').length})`, icon: Users },
    { id: 'newsletter' as const, label: `Newsletter (${newsletterEmails.length})`, icon: Mail },
    { id: 'reviews' as const, label: `Reviews (${reviews.length})`, icon: FileText },
    { id: 'settings' as const, label: 'Store Rules', icon: Settings },
  ];

  return (
    <div className="bg-[#050507] min-h-screen">
      <div className="max-w-[1500px] mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-white/[0.08] pb-6">
          <div>
            <span className="text-[11px] font-bold tracking-[0.22em] text-[#FF1838] uppercase">
              WALTIER MANAGEMENT CONSOLE
            </span>
            <h1 className="font-display font-extrabold text-3xl text-[#F5F3F3] mt-1">
              E-Commerce Command Center
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {tabs.map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`px-4 py-2 rounded-full text-xs font-semibold transition cursor-pointer ${
                  activeTab === tab.id
                    ? 'bg-[#FF1838] text-white shadow-[0_0_18px_-4px_rgba(255,24,56,0.7)]'
                    : 'bg-[#0E0E14] text-[#A5A1A5] hover:text-white border border-white/[0.08]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {/* ================= OVERVIEW ================= */}
        {activeTab === 'overview' && (
          <div className="space-y-8 animate-fadeIn">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
              {statCard(
                'Total Revenue',
                DollarSign,
                `₹${totalRevenue.toLocaleString()}`,
                '+18.4% vs last month',
                'text-emerald-400'
              )}
              {statCard(
                'Total Shipments',
                Package,
                totalOrdersCount.toString(),
                'Shiprocket Air Express active',
                'text-emerald-400'
              )}
              {statCard(
                'Active SKUs',
                BarChart3,
                products.length.toString(),
                '6 curated categories live',
                'text-[#A5A1A5]'
              )}
              {statCard(
                'Free Shipping Above',
                Users,
                `₹${settings.freeShippingThreshold || 599}`,
                'Configurable in Store Rules',
                'text-[#A5A1A5]'
              )}
            </div>

            <div className="bg-[#0E0E14] border border-white/[0.08] p-7 rounded-2xl space-y-4">
              <h3 className="font-display font-bold text-lg text-[#F5F3F3]">Quick Studio Actions</h3>
              <div className="flex flex-wrap gap-3">
                <button
                  type="button"
                  onClick={() => setShowAddModal(true)}
                  className="glow-crimson bg-[#FF1838] hover:bg-[#E01130] text-white text-xs font-semibold px-6 py-3 rounded-full transition flex items-center gap-2 cursor-pointer"
                >
                  <Plus className="w-4 h-4" /> Add New Edition
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('orders')}
                  className="bg-[#151520] hover:bg-[#1E1E2C] text-[#F5F3F3] text-xs font-semibold px-6 py-3 rounded-full border border-white/10 transition flex items-center gap-2 cursor-pointer"
                >
                  <Truck className="w-4 h-4 text-[#FF1838]" /> Manage Orders
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('coupons')}
                  className="bg-[#151520] hover:bg-[#1E1E2C] text-[#F5F3F3] text-xs font-semibold px-6 py-3 rounded-full border border-white/10 transition flex items-center gap-2 cursor-pointer"
                >
                  <TagPlaceholder className="w-4 h-4 text-[#FF1838]" /> Manage Coupons
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('settings')}
                  className="bg-[#151520] hover:bg-[#1E1E2C] text-[#F5F3F3] text-xs font-semibold px-6 py-3 rounded-full border border-white/10 transition flex items-center gap-2 cursor-pointer"
                >
                  <Settings className="w-4 h-4 text-[#FF1838]" /> Store Rules
                </button>
              </div>
            </div>

            {/* Order status snapshot */}
            <div className="bg-[#0E0E14] border border-white/[0.08] p-6 rounded-2xl">
              <h3 className="font-display font-bold text-lg text-[#F5F3F3] mb-4">Order Status Distribution</h3>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                {ORDER_STATUSES.map((st) => {
                  const count = orders.filter((o) => o.orderStatus === st).length;
                  return (
                    <div key={st} className="p-4 bg-[#08080C] rounded-xl border border-white/10">
                      <div className="flex justify-between items-center mb-1">
                        <span className="text-[10px] text-[#A5A1A5] uppercase">{st}</span>
                        <span className="font-mono-num font-bold text-sm text-[#F5F3F3]">{count}</span>
                      </div>
                      <div className="w-full bg-white/10 h-1.5 rounded-full overflow-hidden">
                        <div
                          className="bg-[#FF1838] h-full rounded-full"
                          style={{ width: `${Math.min(100, (count / Math.max(1, totalOrdersCount)) * 100)}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {/* ================= PRODUCTS ================= */}
        {activeTab === 'products' && (
          <div className="space-y-6 animate-fadeIn">
            <div className="flex justify-between items-center">
              <h3 className="font-display font-bold text-lg text-[#F5F3F3]">Catalog Inventory</h3>
              <button
                type="button"
                onClick={() => setShowAddModal(true)}
                className="glow-crimson bg-[#FF1838] hover:bg-[#E01130] text-white text-xs font-semibold px-5 py-2.5 rounded-full transition flex items-center gap-2 cursor-pointer"
              >
                <Plus className="w-4 h-4" /> Add Edition
              </button>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left">
                <thead>
                  <tr className="border-b border-white/10">
                    <th className="pb-3 text-xs text-[#A5A1A5] font-semibold uppercase">Image</th>
                    <th className="pb-3 text-xs text-[#A5A1A5] font-semibold uppercase">Title / Series</th>
                    <th className="pb-3 text-xs text-[#A5A1A5] font-semibold uppercase">Category</th>
                    <th className="pb-3 text-xs text-[#A5A1A5] font-semibold uppercase text-right">Price (₹)</th>
                    <th className="pb-3 text-xs text-[#A5A1A5] font-semibold uppercase text-center">Stock</th>
                    <th className="pb-3 text-xs text-[#A5A1A5] font-semibold uppercase text-center">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {products.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="py-10 text-center text-xs text-[#A5A1A5]">
                        No products in catalog. Add your first edition above.
                      </td>
                    </tr>
                  ) : (
                    products.map((p) => (
                      <tr key={p.id} className="border-b border-white/10 hover:bg-[#0E0E14]/50 transition">
                        <td className="py-4">
                          <img src={p.images?.[0]} alt={p.name} className="w-14 h-16 object-cover rounded-lg bg-[#161622]" />
                        </td>
                        <td className="py-4">
                          <div className="text-[10px] text-[#FF5368] font-bold uppercase mb-1">{p.anime}</div>
                          <h4 className="font-display font-semibold text-sm text-[#F5F3F3] truncate">{p.name}</h4>
                          <p className="text-[10px] text-[#A5A1A5] mt-1">{p.tags?.slice(0, 3).join(' · ') || ''}</p>
                        </td>
                        <td className="py-4 text-xs text-[#F5F3F3]">{p.category}</td>
                        <td className="py-4 text-right">
                          <input
                            type="number"
                            min={49}
                            value={p.price}
                            onChange={(e) => handleUpdateProductPrice(p.id, Number(e.target.value))}
                            className="w-20 bg-[#07070A] border border-white/12 focus:border-[#FF1838] rounded-md px-2 py-1 text-xs font-mono-num text-[#F5F3F3] focus:outline-none"
                          />
                        </td>
                        <td className="py-4 text-center">
                          <span className={`px-2 py-1 rounded text-[10px] font-bold ${p.inStock ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20' : 'bg-[#FF5368]/10 text-[#FF5368] border border-[#FF5368]/20'}`}>
                            {p.inStock ? 'In Stock' : 'Out of Stock'}
                          </span>
                        </td>
                        <td className="py-4 text-center">
                          <button
                            type="button"
                            onClick={() => handleDeleteProduct(p.id)}
                            className="text-[#A5A1A5] hover:text-[#FF1838] p-1.5 transition cursor-pointer" title="Delete Edition"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* ================= ORDERS ================= */}
        {activeTab === 'orders' && (
          <div className="space-y-6 animate-fadeIn">
            <h3 className="font-display font-bold text-lg text-[#F5F3F3]">Orders &amp; Dispatch Status</h3>
            <div className="space-y-4">
              {orders.length === 0 ? (
                <div className="bg-[#0E0E14] border border-white/[0.08] p-10 rounded-2xl text-center text-xs text-[#A5A1A5]">
                  No orders yet. Place a test order in Checkout to manage its live Shiprocket status here.
                </div>
              ) : (
                orders.map((o) => (
                  <div key={o.id} className="bg-[#0E0E14] border border-white/[0.08] p-6 rounded-2xl flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <span className="font-mono-num font-bold text-sm text-[#F5F3F3]">#{o.id}</span>
                        <span className={`text-[11px] px-2.5 py-0.5 rounded-full font-semibold ${statusBadgeClass(o.orderStatus)}`}>
                          {o.orderStatus}
                        </span>
                      </div>
                      <p className="text-xs text-[#A5A1A5]">
                        Customer: <strong className="text-[#F5F3F3]">{o.customerName}</strong> ({o.phone})
                      </p>
                      <p className="text-xs text-[#A5A1A5]">
                        {o.address?.street}, {o.address?.city} – {o.address?.pincode}
                      </p>
                      <p className="text-xs text-[#A5A1A5]">
                        AWB: <strong className="font-mono-num text-[#F5F3F3]">{o.shiprocketAwb}</strong>
                      </p>
                    </div>

                    <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4">
                      <select
                        value={o.orderStatus}
                        onChange={(e) => handleOrderStatusChange(o.id, e.target.value as Order['orderStatus'])}
                        className="bg-[#08080C] border border-white/15 focus:border-[#FF1838] rounded-xl px-3 py-2 text-xs text-[#F5F3F3] focus:outline-none cursor-pointer"
                      >
                        {ORDER_STATUSES.map((st) => (
                          <option key={st} value={st}>{st}</option>
                        ))}
                      </select>

                      <div className="text-right">
                        <p className="font-mono-num font-bold text-lg text-[#F5F3F3]">₹{o.total}</p>
                        <p className="text-[10px] text-[#A5A1A5] uppercase">{o.paymentMethod}</p>
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        )}

        {/* ================= COUPONS ================= */}
        {activeTab === 'coupons' && (
          <div className="space-y-6 animate-fadeIn">
            <div className="flex justify-between items-center">
              <h3 className="font-display font-bold text-lg text-[#F5F3F3]">Promo Code Management</h3>
              <button
                type="button"
                onClick={() => setShowCouponModal(true)}
                className="glow-crimson bg-[#FF1838] hover:bg-[#E01130] text-white text-xs font-semibold px-5 py-2.5 rounded-full transition flex items-center gap-2 cursor-pointer"
              >
                <Plus className="w-4 h-4" /> Add Coupon
              </button>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left">
                <thead>
                  <tr className="border-b border-white/10">
                    <th className="pb-3 text-xs text-[#A5A1A5] font-semibold uppercase">Code</th>
                    <th className="pb-3 text-xs text-[#A5A1A5] font-semibold uppercase">Discount</th>
                    <th className="pb-3 text-xs text-[#A5A1A5] font-semibold uppercase text-right">Min Order (₹)</th>
                    <th className="pb-3 text-xs text-[#A5A1A5] font-semibold uppercase">Description</th>
                    <th className="pb-3 text-xs text-[#A5A1A5] font-semibold uppercase text-center">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {coupons.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="py-10 text-center text-xs text-[#A5A1A5]">
                        No coupons configured. Add your first promo code above.
                      </td>
                    </tr>
                  ) : (
                    coupons.map((c) => (
                      <tr key={c.code} className="border-b border-white/10 hover:bg-[#0E0E14]/50 transition">
                        <td className="py-4">
                          <span className="font-mono-num text-xs font-bold text-[#F5F3F3] uppercase">{c.code}</span>
                        </td>
                        <td className="py-4 text-xs text-[#F5F3F3]">{c.discountPercent}% OFF</td>
                        <td className="py-4 text-right text-xs text-[#F5F3F3]">{c.minOrderAmount}</td>
                        <td className="py-4 text-xs text-[#A5A1A5]">{c.description}</td>
                        <td className="py-4 text-center">
                          <button
                            type="button"
                            onClick={() => handleDeleteCoupon(c.code)}
                            className="text-[#A5A1A5] hover:text-[#FF1838] p-1.5 transition cursor-pointer" title="Delete Coupon"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* ================= USERS ================= */}
        {activeTab === 'users' && (
          <div className="space-y-6 animate-fadeIn">
            <h3 className="font-display font-bold text-lg text-[#F5F3F3]">Customer Management</h3>
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left">
                <thead>
                  <tr className="border-b border-white/10">
                    <th className="pb-3 text-xs text-[#A5A1A5] font-semibold uppercase">Name</th>
                    <th className="pb-3 text-xs text-[#A5A1A5] font-semibold uppercase">Email</th>
                    <th className="pb-3 text-xs text-[#A5A1A5] font-semibold uppercase text-center">Role</th>
                    <th className="pb-3 text-xs text-[#A5A1A5] font-semibold uppercase text-center">Action</th>
                  </tr>
                </thead>
                <tbody>
                  {usersList.length === 0 ? (
                    <tr>
                      <td colSpan={4} className="py-10 text-center text-xs text-[#A5A1A5]">
                        No users found.
                      </td>
                    </tr>
                  ) : (
                    usersList.map((u) => (
                      <tr key={u.id} className="border-b border-white/10 hover:bg-[#0E0E14]/50 transition">
                        <td className="py-4 text-xs text-[#F5F3F3]">{u.name}</td>
                        <td className="py-4 text-xs text-[#A5A1A5]">{u.email}</td>
                        <td className="py-4 text-center">
                          <span
                            className={`px-2 py-1 rounded text-[10px] font-bold ${u.role === 'admin' ? 'bg-[#FF1838]/20 text-[#FF1838] border border-[#FF1838]/30' : 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'}`}
                          >
                            {u.role}
                          </span>
                        </td>
                        <td className="py-4 text-center">
                          <button
                            type="button"
                            onClick={() => handleToggleUserRole(u.id, u.role)}
                            className="bg-[#08080C] border border-white/10 hover:border-[#FF1838]/50 text-[10px] text-[#A5A1A5] hover:text-[#F5F3F3] px-3 py-1.5 rounded transition cursor-pointer"
                          >
                            Make {u.role === 'admin' ? 'Customer' : 'Admin'}
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* ================= NEWSLETTER ================= */}
        {activeTab === 'newsletter' && (
          <div className="space-y-6 animate-fadeIn">
            <h3 className="font-display font-bold text-lg text-[#F5F3F3]">Newsletter Subscribers</h3>
            <div className="bg-[#0E0E14] border border-white/[0.08] p-6 rounded-2xl">
              {newsletterEmails.length === 0 ? (
                <p className="text-xs text-[#A5A1A5] text-center py-8">No subscribers yet. Customers can subscribe via the Footer on the storefront.</p>
              ) : (
                <div className="space-y-3">
                  {newsletterEmails.map((email, i) => (
                    <div key={i} className="flex items-center justify-between p-3 bg-[#08080C] rounded-xl border border-white/10">
                      <span className="text-xs text-[#F5F3F3] font-mono-num">{email}</span>
                      <span className="text-[10px] text-[#A5A1A5]">Subscriber #{i + 1}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* ================= REVIEWS ================= */}
        {activeTab === 'reviews' && (
          <div className="space-y-6 animate-fadeIn">
            <h3 className="font-display font-bold text-lg text-[#F5F3F3]">Review Moderation</h3>
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left">
                <thead>
                  <tr className="border-b border-white/10">
                    <th className="pb-3 text-xs text-[#A5A1A5] font-semibold uppercase">Customer</th>
                    <th className="pb-3 text-xs text-[#A5A1A5] font-semibold uppercase text-center">Rating</th>
                    <th className="pb-3 text-xs text-[#A5A1A5] font-semibold uppercase">Anime / Product</th>
                    <th className="pb-3 text-xs text-[#A5A1A5] font-semibold uppercase">Comment</th>
                    <th className="pb-3 text-xs text-[#A5A1A5] font-semibold uppercase text-center">Action</th>
                  </tr>
                </thead>
                <tbody>
                  {reviews.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="py-10 text-center text-xs text-[#A5A1A5]">
                        No reviews to moderate.
                      </td>
                    </tr>
                  ) : (
                    reviews.map((r) => (
                      <tr key={r.id} className="border-b border-white/10 hover:bg-[#0E0E14]/50 transition">
                        <td className="py-4 text-xs text-[#F5F3F3]">{r.customerName}</td>
                        <td className="py-4 text-center">
                          <div className="flex justify-center gap-1">
                            {'★'.repeat(r.rating)}{'☆'.repeat(5 - r.rating)}
                          </div>
                          <span className="text-[10px] text-[#A5A1A5] block mt-1">{r.rating}/5</span>
                        </td>
                        <td className="py-4 text-xs text-[#A5A1A5]">{r.animeTitle || 'General'}</td>
                        <td className="py-4 text-xs text-[#A5A1A5] max-w-xs truncate">{r.comment}</td>
                        <td className="py-4 text-center">
                          <button
                            type="button"
                            onClick={() => handleDeleteReview(r.id)}
                            className="text-[#A5A1A5] hover:text-[#FF1838] p-1.5 transition cursor-pointer" title="Delete Review"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* ================= SETTINGS ================= */}
        {activeTab === 'settings' && (
          <div className="max-w-lg bg-[#0E0E14] border border-white/[0.08] p-7 rounded-3xl space-y-5 animate-fadeIn">
            <h3 className="font-display font-bold text-lg text-[#F5F3F3]">Free Shipping Rule</h3>
            <p className="text-xs text-[#A5A1A5] leading-relaxed">
              Configure the cart subtotal threshold (in INR) required to unlock complimentary Pan-India Shiprocket Express delivery.
            </p>
            <form onSubmit={handleSaveSettings} className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-[#A5A1A5] mb-1.5">
                  Free Shipping Threshold (₹)
                </label>
                <input
                  type="number"
                  min={0}
                  value={thresholdInput}
                  onChange={(e) => setThresholdInput(e.target.value)}
                  className="w-full bg-[#08080C] border border-white/12 focus:border-[#FF1838] rounded-xl px-4 py-3 text-sm font-mono-num text-[#F5F3F3] focus:outline-none"
                />
              </div>
              <button
                type="submit"
                className="glow-crimson bg-[#FF1838] hover:bg-[#E01130] text-white px-6 py-3 rounded-xl text-xs font-semibold inline-flex items-center gap-2 cursor-pointer"
              >
                {savedNotice ? <Check className="w-4 h-4" /> : <Save className="w-4 h-4" />}
                <span>{savedNotice ? 'Saved!' : 'Save Threshold'}</span>
              </button>
            </form>
          </div>
        )}

        {/* ================= ADD PRODUCT MODAL ================= */}
        {showAddModal && (
          <div className="fixed inset-0 z-50 px-4 flex items-center justify-center">
            <div className="fixed inset-0 bg-black/80 backdrop-blur-md" onClick={() => setShowAddModal(false)} />
            <div className="relative w-full max-w-lg bg-[#0E0E14] border border-white/12 rounded-3xl p-7 z-10 space-y-5">
              <h3 className="font-display font-bold text-lg text-[#F5F3F3]">Add New WALTIER Edition</h3>
              <form onSubmit={handleAddProduct} className="space-y-4">
                <div>
                  <label className="block text-xs font-medium text-[#A5A1A5] mb-1">Edition Title</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Obsidian Shogun — Midnight Blade"
                    value={newTitle}
                    onChange={(e) => setNewTitle(e.target.value)}
                    className="w-full bg-[#08080C] border border-white/12 focus:border-[#FF1838] rounded-xl px-4 py-2.5 text-xs text-[#F5F3F3] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#A5A1A5] mb-1">Series / Collection</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Crimson Ronin"
                    value={newSeries}
                    onChange={(e) => setNewSeries(e.target.value)}
                    className="w-full bg-[#08080C] border border-white/12 focus:border-[#FF1838] rounded-xl px-4 py-2.5 text-xs text-[#F5F3F3] focus:outline-none"
                  />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-medium text-[#A5A1A5] mb-1">Price (INR)</label>
                    <input
                      type="number"
                      required
                      value={newPrice}
                      onChange={(e) => setNewPrice(e.target.value)}
                      className="w-full bg-[#08080C] border border-white/12 focus:border-[#FF1838] rounded-xl px-4 py-2.5 text-xs font-mono-num text-[#F5F3F3] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#A5A1A5] mb-1">Category</label>
                    <select
                      value={newCategory}
                      onChange={(e) => setNewCategory(e.target.value as Product['category'])}
                      className="w-full bg-[#08080C] border border-white/12 focus:border-[#FF1838] rounded-xl px-4 py-2.5 text-xs text-[#F5F3F3] focus:outline-none"
                    >
                      <option value="anime-posters">Anime Posters</option>
                      <option value="manga-art">Manga Art Panels</option>
                      <option value="poster-bundles">Poster Bundles</option>
                      <option value="framed-posters">Framed Art</option>
                      <option value="stickers">Vinyl Stickers</option>
                    </select>
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#A5A1A5] mb-1">Studio Artwork Asset</label>
                  <select
                    value={newImage}
                    onChange={(e) => setNewImage(e.target.value)}
                    className="w-full bg-[#08080C] border border-white/12 focus:border-[#FF1838] rounded-xl px-4 py-2.5 text-xs text-[#F5F3F3] focus:outline-none"
                  >
                    {ARTWORK_PRESETS.map((art) => (
                      <option key={art.label} value={art.url}>{art.label}</option>
                    ))}
                  </select>
                </div>
                <div className="flex gap-3 pt-2">
                  <button
                    type="submit"
                    className="glow-crimson flex-1 bg-[#FF1838] hover:bg-[#E01130] text-white py-3 rounded-xl text-xs font-semibold cursor-pointer"
                  >
                    Publish Edition
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowAddModal(false)}
                    className="bg-[#161622] text-[#A5A1A5] px-6 py-3 rounded-xl text-xs font-semibold cursor-pointer"
                  >
                    Cancel
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* ================= ADD COUPON MODAL ================= */}
        {showCouponModal && (
          <div className="fixed inset-0 z-50 px-4 flex items-center justify-center">
            <div className="fixed inset-0 bg-black/80 backdrop-blur-md" onClick={() => setShowCouponModal(false)} />
            <div className="relative w-full max-w-md bg-[#0E0E14] border border-white/12 rounded-3xl p-7 z-10 space-y-5">
              <h3 className="font-display font-bold text-lg text-[#F5F3F3]">Create Promo Code</h3>
              <form onSubmit={handleAddCoupon} className="space-y-4">
                <div>
                  <label className="block text-xs font-medium text-[#A5A1A5] mb-1">Coupon Code</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. WALTIER10"
                    value={couponCode}
                    onChange={(e) => setCouponCode(e.target.value)}
                    className="w-full bg-[#08080C] border border-white/12 focus:border-[#FF1838] rounded-xl px-4 py-2.5 text-xs text-[#F5F3F3] uppercase focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#A5A1A5] mb-1">Discount Percent</label>
                  <input
                    type="number"
                    min={1}
                    max={100}
                    required
                    value={couponPercent}
                    onChange={(e) => setCouponPercent(e.target.value)}
                    className="w-full bg-[#08080C] border border-white/12 focus:border-[#FF1838] rounded-xl px-4 py-2.5 text-xs font-mono-num text-[#F5F3F3] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#A5A1A5] mb-1">Min Order Amount (₹)</label>
                  <input
                    type="number"
                    min={0}
                    value={couponMin}
                    onChange={(e) => setCouponMin(e.target.value)}
                    className="w-full bg-[#08080C] border border-white/12 focus:border-[#FF1838] rounded-xl px-4 py-2.5 text-xs font-mono-num text-[#F5F3F3] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#A5A1A5] mb-1">Description</label>
                  <input
                    type="text"
                    placeholder="e.g. 10% OFF on first order"
                    value={couponDesc}
                    onChange={(e) => setCouponDesc(e.target.value)}
                    className="w-full bg-[#08080C] border border-white/12 focus:border-[#FF1838] rounded-xl px-4 py-2.5 text-xs text-[#F5F3F3] focus:outline-none"
                  />
                </div>
                <div className="flex gap-3 pt-2">
                  <button
                    type="submit"
                    className="glow-crimson flex-1 bg-[#FF1838] hover:bg-[#E01130] text-white py-3 rounded-xl text-xs font-semibold cursor-pointer"
                  >
                    Create Coupon
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowCouponModal(false)}
                    className="bg-[#161622] text-[#A5A1A5] px-6 py-3 rounded-xl text-xs font-semibold cursor-pointer"
                  >
                    Cancel
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

/* Helper: stat card */
function statCard(title: string, Icon: React.ComponentType<any>, value: string, sub: string, subColor: string) {
  return (
    <div className="bg-[#0E0E14] border border-white/[0.08] p-6 rounded-2xl space-y-2">
      <div className="flex items-center justify-between text-[#A5A1A5]">
        <span className="text-xs font-semibold uppercase">{title}</span>
        <Icon className="w-5 h-5 text-[#FF1838]" />
      </div>
      <p className="font-mono-num font-extrabold text-3xl text-[#F5F3F3]">{value}</p>
      <p className={`text-[11px] font-bold ${subColor}`}>{sub}</p>
    </div>
  );
}

/* Helper: order status badge color */
function statusBadgeClass(status: Order['orderStatus']): string {
  switch (status) {
    case 'Processing': return 'bg-[#FF1838]/15 border border-[#FF1838]/35 text-[#FF5368]';
    case 'Printing & Packed': return 'bg-[#1a1a2e]/80 border border-white/20 text-[#A5A1A5]';
    case 'Dispatched': return 'bg-[#2563eb]/20 border border-[#2563eb]/40 text-[#60a5fa]';
    case 'Out for Delivery': return 'bg-[#f59e0b]/20 border border-[#f59e0b]/40 text-[#fbbf24]';
    case 'Delivered': return 'bg-emerald-500/20 border border-emerald-500/40 text-emerald-400';
    case 'Cancelled': return 'bg-[#475569]/20 border border-[#475569]/40 text-[#94a3b8]';
    default: return 'bg-[#1a1a2e]/80 border border-white/20 text-[#A5A1A5]';
  }
}

/* Fallback icon component (Tag isn't in lucide-react import above) */
const TagPlaceholder = (props: any) => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" {...props}>
    <path d="M20.59 13.41l-7.17 7.17a2 2 0 0 1-2.83 0L2 16l1.59-1.59a2 2 0 0 1 0-2.83l7.17-7.17a2 2 0 0 1 2.83 0z" />
    <path d="M1 18h3" />
  </svg>
);
