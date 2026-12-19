import React, { useState, useEffect, useCallback } from 'react';
import {
  Product,
  ProductCategory,
  CartItem,
  Order,
  Coupon,
} from './types';
import * as api from './lib/api';
import { AnnouncementBar } from './components/AnnouncementBar';
import { Navbar } from './components/Navbar';
import { Footer } from './components/Footer';
import { CartDrawer } from './components/CartDrawer';
import { SearchModal } from './components/SearchModal';
import { AuthModal } from './components/AuthModal';
import { ToastProvider, ToastContainer } from './components/Toast';

import { HomeView } from './pages/HomeView';
import { ShopView } from './pages/ShopView';
import { ProductDetailView } from './pages/ProductDetailView';
import { CustomBuilderView } from './pages/CustomBuilderView';
import { CheckoutView } from './pages/CheckoutView';
import { TrackOrderView } from './pages/TrackOrderView';
import { WishlistView } from './pages/WishlistView';
import { AccountView } from './pages/AccountView';
import { AdminDashboard } from './pages/AdminDashboard';
import { InfoPageView } from './pages/InfoPages';
import { ForgotPasswordView } from './pages/ForgotPasswordView';
import { ResetPasswordView } from './pages/ResetPasswordView';
import { VerifyEmailView } from './pages/VerifyEmailView';

export default function App() {
  const [currentView, setCurrentView] = useState('home');
  const [products, setProducts] = useState<Product[]>([]);
  const [productsLoaded, setProductsLoaded] = useState(false);
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [selectedShopCategory, setSelectedShopCategory] = useState<ProductCategory | 'all'>('all');
  const [freeShippingThreshold, setFreeShippingThreshold] = useState<number>(599);

  // Cart state
  const [cart, setCart] = useState<CartItem[]>([]);
  const [cartLoaded, setCartLoaded] = useState(false);

  // Wishlist state
  const [wishlist, setWishlist] = useState<string[]>([]);
  const [wishlistLoaded, setWishlistLoaded] = useState(false);

  // User state
  const [user, setUser] = useState<any>(null);
  const [userLoaded, setUserLoaded] = useState(false);

  // Orders state
  const [orders, setOrders] = useState<Order[]>([]);

  const [appliedCoupon, setAppliedCoupon] = useState<Coupon | null>(null);

  // Modal states
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [isAuthOpen, setIsAuthOpen] = useState(false);

  /* ------------------------------------------------------------------ */
  /* Init: load products + restore authenticated session                */
  /* ------------------------------------------------------------------ */
  useEffect(() => {
    let cancelled = false;

    const init = async () => {
      // 1. Always load products FIRST so the catalog is never empty after token-based entry
      try {
        const backendProducts = await api.apiGetProducts();
        if (backendProducts.length > 0 && !cancelled) {
          setProducts(backendProducts);
        }
      } catch {
        // Backend down — whatever mock products are already in state will show
      }
      if (!cancelled) setProductsLoaded(true);

      // Route token-based email links (verify / reset-password) opened from inbox
      const params = new URLSearchParams(window.location.search);
      const urlToken = params.get('token');
      if (urlToken && !cancelled) {
        window.history.replaceState({}, document.title, window.location.pathname);
        if (window.location.pathname.includes('verify-email')) {
          setCurrentView('verify-email');
          setCartLoaded(true);
          setWishlistLoaded(true);
          setUserLoaded(true);
          return;
        }
        if (window.location.pathname.includes('reset-password')) {
          setCurrentView('reset-password');
          setCartLoaded(true);
          setWishlistLoaded(true);
          setUserLoaded(true);
          return;
        }
      }

      // 2. Restore session from stored JWT
      const token = api.getToken();
      const storedUser = api.getUser();
      if (token && storedUser) {
        try {
          const me = await api.apiMe();
          if (me?.success && me.user && !cancelled) {
            setUser(me.user);
            // Load backend-backed cart / wishlist / orders
            const [cartItems, wishlistIds, userOrders] = await Promise.all([
              api.apiGetCart().catch(() => [] as any[]),
              api.apiGetWishlist().catch(() => [] as string[]),
              api.apiGetOrders().catch(() => [] as Order[]),
            ]);
            if (!cancelled) {
              setCart(cartItems);
              setWishlist(wishlistIds);
              setOrders(userOrders);
            }
          } else {
            localStorage.removeItem('waltier_token');
            localStorage.removeItem('waltier_user');
          }
        } catch {
          localStorage.removeItem('waltier_token');
          localStorage.removeItem('waltier_user');
        }
      }
      if (!cancelled) {
        setCartLoaded(true);
        setWishlistLoaded(true);
        setUserLoaded(true);
      }
    };

    init();
    return () => { cancelled = true; };
  }, []);

  /* ------------------------------------------------------------------ */
  /* Persist guest cart to localStorage (unauthenticated users only)   */
  /* ------------------------------------------------------------------ */
  useEffect(() => {
    if (!user && cartLoaded) {
      try {
        localStorage.setItem('waltier_cart', JSON.stringify(cart));
      } catch {}
    }
  }, [user, cart, cartLoaded]);

  useEffect(() => {
    if (!user && wishlistLoaded) {
      try {
        localStorage.setItem('waltier_wishlist', JSON.stringify(wishlist));
      } catch {}
    }
  }, [!user ? wishlist : null, wishlistLoaded]);

  useEffect(() => {
    if (user) {
      try {
        localStorage.setItem('waltier_user', JSON.stringify(user));
      } catch {}
    }
  }, [user]);

  useEffect(() => {
    if (user && orders.length > 0) {
      try {
        localStorage.setItem('waltier_orders', JSON.stringify(orders));
      } catch {}
    }
  }, [user, orders]);

  // Load admin shipping-threshold setting so the storefront reflects admin config
  useEffect(() => {
    let cancelled = false;
    const loadSettings = async () => {
      if (!user || user.role !== 'admin') return;
      try {
        const settings = await api.apiAdminGetSettings();
        const t = Number(settings?.freeShippingThreshold);
        if (!cancelled && !isNaN(t) && t > 0) setFreeShippingThreshold(t);
      } catch {
        // Backend down or non-admin — keep the default threshold
      }
    };
    loadSettings();
    return () => { cancelled = true; };
  }, [user]);

  const navigate = (view: string) => {
    setCurrentView(view);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSelectCategory = (cat: ProductCategory | 'all') => {
    setSelectedShopCategory(cat);
    navigate('shop');
  };

  /* ------------------------------------------------------------------ */
  /* Cart actions (backend-synced when logged in, localStorage only    */
  /* when guest)                                                        */
  /* ------------------------------------------------------------------ */
  const handleAddToCart = useCallback(
    async (
      product: Product,
      size: 'A4' | 'A3' | 'A3+' = 'A3',
      finish: string = 'Museum Matte Laminate',
      frame?: string,
      qty: number = 1
    ) => {
      const sizeObj = product.sizes.find((s) => s.name === size) || product.sizes[0];
      const finishObj = product.finishes.find((f) => f.name === finish || f.id === finish);
      const frameObj = product.frames?.find((f) => f.name === frame || f.id === frame);

      const price = sizeObj.price + (finishObj?.priceExtra || 0) + (frameObj?.priceExtra || 0);
      const frameName = frameObj && frameObj.id !== 'none' ? frameObj.name : undefined;
      const cartItemId = `${product.id}_${size}_${finishObj?.name || finish}_${frameName || 'none'}`;

      const item: CartItem = {
        cartItemId,
        productId: product.id,
        name: product.name,
        image: product.images[0],
        price,
        size,
        finish: finishObj?.name || finish,
        frame: frameName,
        quantity: qty,
      };

      if (user) {
        const next = await api.apiAddToCart(item);
        setCart(next);
      } else {
        setCart((prev) => {
          const existingIndex = prev.findIndex((i) => i.cartItemId === cartItemId);
          if (existingIndex > -1) {
            const updated = [...prev];
            updated[existingIndex] = { ...updated[existingIndex], quantity: updated[existingIndex].quantity + qty };
            return updated;
          }
          return [item, ...prev];
        });
      }

      setIsCartOpen(true);
    },
    [user]
  );

  const handleBuyNow = useCallback(
    async (
      product: Product,
      size: 'A4' | 'A3' | 'A3+' = 'A3',
      finish: string = 'Museum Matte Laminate',
      frame?: string,
      qty: number = 1
    ) => {
      if (user) {
        await handleAddToCart(product, size, finish, frame, qty);
        setIsCartOpen(false);
        navigate('checkout');
      } else {
        await handleAddToCart(product, size, finish, frame, qty);
        setIsCartOpen(false);
        navigate('checkout');
      }
    },
    [user, handleAddToCart, navigate]
  );

  const handleAddCustomToCart = useCallback(
    async (item: CartItem) => {
      if (user) {
        const next = await api.apiAddToCart(item);
        setCart(next);
      } else {
        setCart((prev) => [item, ...prev]);
      }
      setIsCartOpen(true);
    },
    [user]
  );

  const handleUpdateQuantity = useCallback(
    async (cartItemId: string, newQty: number) => {
      if (user) {
        const next = await api.apiUpdateQuantity(cartItemId, newQty);
        setCart(next);
      } else {
        setCart((prev) =>
          prev.map((item) => (item.cartItemId === cartItemId ? { ...item, quantity: newQty } : item))
        );
      }
    },
    [user]
  );

  const handleRemoveItem = useCallback(
    async (cartItemId: string) => {
      if (user) {
        const next = await api.apiRemoveFromCart(cartItemId);
        setCart(next);
      } else {
        setCart((prev) => prev.filter((item) => item.cartItemId !== cartItemId));
      }
    },
    [user]
  );

  const handleToggleWishlist = useCallback(
    async (productId: string) => {
      if (user) {
        const next = await api.apiToggleWishlist(productId);
        setWishlist(next);
      } else {
        setWishlist((prev) =>
          prev.includes(productId) ? prev.filter((id) => id !== productId) : [...prev, productId]
        );
      }
    },
    [user]
  );

  const handleSelectProduct = (product: Product) => {
    setSelectedProduct(product);
    navigate('product-detail');
  };

  const handleOrderSuccess = (newOrder: Order) => {
    setOrders((prev) => [newOrder, ...prev]);
    if (user) {
      api.apiSyncCart([]).then((synced) => setCart(synced)).catch(() => setCart([]));
      api.apiGetOrders().then((fresh) => setOrders(fresh)).catch(() => {});
    } else {
      setCart([]);
    }
    setAppliedCoupon(null);
  };

  const handleUpdateOrderStatus = async (orderId: string, status: Order['orderStatus']) => {
    setOrders((prev) =>
      prev.map((o) => (o.id === orderId ? { ...o, orderStatus: status } : o))
    );
    try {
      await api.apiUpdateOrderStatus(orderId, status);
    } catch {
      // Local state already updated
    }
    try {
      const fresh = await api.apiGetOrders();
      setOrders(fresh);
    } catch {}
  };

  const cartCount = cart.reduce((sum, item) => sum + item.quantity, 0);

  return (
    <ToastProvider>
      <div className="min-h-screen bg-[#050507] text-[#F5F3F3] flex flex-col font-sans selection:bg-[#FF1838] selection:text-white">
        <AnnouncementBar />

      <Navbar
        currentView={currentView}
        setCurrentView={navigate}
        onSelectCategory={handleSelectCategory}
        cartCount={cartCount}
        wishlistCount={wishlist.length}
        setIsCartOpen={setIsCartOpen}
        setIsSearchOpen={setIsSearchOpen}
        setIsAuthOpen={setIsAuthOpen}
        user={user}
        isAuthReady={userLoaded}
      />

      <main className="flex-grow">
        {currentView === 'home' && (
          <HomeView
            products={products}
            onSelectProduct={handleSelectProduct}
            onAddToCart={handleAddToCart}
            onToggleWishlist={handleToggleWishlist}
            wishlist={wishlist}
            setCurrentView={navigate}
            onSelectCategory={handleSelectCategory}
          />
        )}

        {(currentView === 'shop' || currentView === 'collections') && (
          <ShopView
            products={products}
            selectedCategory={selectedShopCategory}
            onSelectCategory={setSelectedShopCategory}
            onSelectProduct={handleSelectProduct}
            onAddToCart={handleAddToCart}
            onToggleWishlist={handleToggleWishlist}
            wishlist={wishlist}
          />
        )}

        {currentView === 'product-detail' && selectedProduct && (
          <ProductDetailView
            product={selectedProduct}
            allProducts={products}
            onSelectProduct={handleSelectProduct}
            onAddToCart={handleAddToCart}
            onBuyNow={handleBuyNow}
            onToggleWishlist={handleToggleWishlist}
            wishlist={wishlist}
            user={user}
            setIsAuthOpen={setIsAuthOpen}
          />
        )}

        {currentView === 'custom-builder' && (
          <CustomBuilderView
            onAddCustomToCart={handleAddCustomToCart}
            setCurrentView={navigate}
          />
        )}

        {currentView === 'checkout' && (
          <CheckoutView
            cart={cart}
            appliedCoupon={appliedCoupon}
            onOrderSuccess={handleOrderSuccess}
            setCurrentView={navigate}
            user={user}
            freeShippingThreshold={freeShippingThreshold}
          />
        )}

        {currentView === 'track' && <TrackOrderView orders={orders} />}

        {currentView === 'wishlist' && (
          <WishlistView
            products={products}
            wishlist={wishlist}
            onSelectProduct={handleSelectProduct}
            onAddToCart={handleAddToCart}
            onToggleWishlist={handleToggleWishlist}
            setCurrentView={navigate}
          />
        )}

        {currentView === 'forgot-password' && (
          <ForgotPasswordView setCurrentView={navigate} />
        )}
        {currentView === 'reset-password' && <ResetPasswordView setCurrentView={navigate} />}
        {currentView === 'verify-email' && <VerifyEmailView setCurrentView={navigate} />}

        {currentView === 'account' && (
          <AccountView
            user={user}
            onLogout={() => {
              setUser(null);
              setCart([]);
              setWishlist([]);
              setOrders([]);
              localStorage.removeItem('waltier_token');
              localStorage.removeItem('waltier_user');
              localStorage.removeItem('waltier_cart');
              localStorage.removeItem('waltier_wishlist');
            }}
            orders={orders}
            setCurrentView={navigate}
            setCart={setCart}
          />
        )}

        {currentView === 'admin' && (
          <AdminDashboard
            user={user}
            setCurrentView={navigate}
            onSettingsChange={setFreeShippingThreshold}
          />
        )}

        {[
          'about',
          'contact',
          'faq',
          'shipping-policy',
          'return-policy',
          'privacy-policy',
          'terms',
          'copyright',
        ].includes(currentView) && <InfoPageView view={currentView} />}
      </main>

      <Footer setCurrentView={navigate} onSelectCategory={handleSelectCategory} />

      <CartDrawer
        isOpen={isCartOpen}
        onClose={() => setIsCartOpen(false)}
        cart={cart}
        onUpdateQuantity={handleUpdateQuantity}
        onRemoveItem={handleRemoveItem}
        onProceedToCheckout={() => navigate('checkout')}
        appliedCoupon={appliedCoupon}
        setAppliedCoupon={setAppliedCoupon}
        freeShippingThreshold={freeShippingThreshold}
      />

      <SearchModal
        isOpen={isSearchOpen}
        onClose={() => setIsSearchOpen(false)}
        products={products}
        onSelectProduct={handleSelectProduct}
      />

      <AuthModal
        isOpen={isAuthOpen}
        onClose={() => setIsAuthOpen(false)}
        onForgotPassword={() => { setIsAuthOpen(false); setCurrentView('forgot-password'); }}
        onLogin={async (loggedUser) => {
          setUser(loggedUser);
          const [cartItems, wishlistIds, userOrders] = await Promise.all([
            api.apiGetCart().catch(() => [] as any[]),
            api.apiGetWishlist().catch(() => [] as string[]),
            api.apiGetOrders().catch(() => [] as Order[]),
          ]);
          setCart(cartItems);
          setWishlist(wishlistIds);
          setOrders(userOrders);
          // Merge any guest cart into backend cart
          const guestCart = (() => {
            try {
              return JSON.parse(localStorage.getItem('waltier_cart') || '[]');
            } catch {
              return [];
            }
          })();
          if (guestCart.length > 0) {
            try {
              const merged = await api.apiSyncCart([...guestCart, ...cartItems]);
              setCart(merged);
            } catch {
              // Sync failed — keep cart as-is
            }
            localStorage.removeItem('waltier_cart');
          }
        }}
      />

      <ToastContainer />
      </div>
    </ToastProvider>
  );
}
