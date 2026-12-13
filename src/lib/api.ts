import {
  Product,
  CartItem,
  Order,
  Coupon,
  UserProfile,
  Review,
} from '../types';

const API_BASE = import.meta.env.VITE_API_BASE || '';

type AuthUser = {
  id: string;
  name: string;
  email: string;
  role: string;
  phone?: string;
  addresses?: any[];
};

/* ------------------------------------------------------------------ */
/* Helpers                                                            */
/* ------------------------------------------------------------------ */

function getToken(): string | null {
  if (typeof localStorage === 'undefined') return null;
  return localStorage.getItem('waltier_token');
}

function getUser(): AuthUser | null {
  if (typeof localStorage === 'undefined') return null;
  const raw = localStorage.getItem('waltier_user');
  if (!raw) return null;
  try {
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

async function request(
  path: string,
  { method = 'GET', body, auth = true, headers: extra = {} }: {
    method?: string;
    body?: unknown;
    auth?: boolean;
    headers?: Record<string, string>;
  } = {}
): Promise<Response> {
  const token = auth ? getToken() : null;
  const headers: Record<string, string> = {};
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  if (token) headers['Authorization'] = `Bearer ${token}`;
  Object.assign(headers, extra);

  const res = await fetch(`${API_BASE}${path}`, {
    method,
    headers,
    ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
  });
  return res;
}

async function json<T = any>(res: Response): Promise<T> {
  const text = await res.text();
  if (!text) return null as unknown as T;
  try {
    return JSON.parse(text);
  } catch {
    return null as unknown as T;
  }
}

/* ------------------------------------------------------------------ */
/* Auth                                                               */
/* ------------------------------------------------------------------ */

export async function apiLogin(email: string, password: string) {
  const res = await request('/api/auth/login', { method: 'POST', body: { email, password }, auth: false });
  const data = await json<{ success: boolean; token?: string; user?: AuthUser; error?: string }>(res);
  if (!res.ok || !data?.success || !data.token || !data.user) {
    throw new Error(data?.error || 'Invalid email or password');
  }
  return data as { success: true; token: string; user: AuthUser };
}

export async function apiRegister(name: string, email: string, password: string) {
  const res = await request('/api/auth/register', {
    method: 'POST',
    body: { name, email, password },
    auth: false,
  });
  const data = await json<{ success: boolean; token?: string; user?: AuthUser; error?: string }>(res);
  if (!res.ok || !data?.success || !data.token || !data.user) {
    throw new Error(data?.error || 'Registration failed');
  }
  return data as { success: true; token: string; user: AuthUser };
}

export async function apiMe() {
  const res = await request('/api/auth/me');
  if (!res.ok) return null;
  return json<{ success: boolean; user?: AuthUser }>(res);
}

/* ------------------------------------------------------------------ */
/* Addresses                                                          */
/* ------------------------------------------------------------------ */

export async function apiGetAddresses() {
  const res = await request('/api/auth/addresses');
  const data = await json<{ success: boolean; addresses?: any[] }>(res);
  return data?.addresses ?? [];
}

export async function apiAddAddress(address: {
  street: string;
  city: string;
  state: string;
  pincode: string;
  country?: string;
  isDefault?: boolean;
}) {
  const res = await request('/api/auth/addresses', { method: 'POST', body: address });
  const data = await json<{ success: boolean; address?: any; addresses?: any[]; error?: string }>(res);
  if (!res.ok || !data?.success) {
    throw new Error(data?.error || 'Failed to add address');
  }
  return data;
}

export async function apiUpdateAddress(addressId: string, updates: Partial<{
  street: string;
  city: string;
  state: string;
  pincode: string;
  country: string;
  isDefault: boolean;
}>) {
  const res = await request(`/api/auth/addresses/${encodeURIComponent(addressId)}`, {
    method: 'PUT',
    body: updates,
  });
  const data = await json<{ success: boolean; addresses?: any[]; error?: string }>(res);
  if (!res.ok || !data?.success) {
    throw new Error(data?.error || 'Failed to update address');
  }
  return data.addresses ?? [];
}

export async function apiDeleteAddress(addressId: string) {
  const res = await request(`/api/auth/addresses/${encodeURIComponent(addressId)}`, { method: 'DELETE' });
  const data = await json<{ success: boolean; addresses?: any[]; error?: string }>(res);
  if (!res.ok || !data?.success) {
    throw new Error(data?.error || 'Failed to delete address');
  }
  return data.addresses ?? [];
}

export async function apiSetDefaultAddress(addressId: string) {
  const res = await request(`/api/auth/addresses/${encodeURIComponent(addressId)}/default`, {
    method: 'PATCH',
  });
  const data = await json<{ success: boolean; addresses?: any[]; error?: string }>(res);
  if (!res.ok || !data?.success) {
    throw new Error(data?.error || 'Failed to set default address');
  }
  return data.addresses ?? [];
}

export async function apiForgotPassword(email: string) {
  const res = await request('/api/auth/forgot-password', { method: 'POST', body: { email }, auth: false });
  return json<{ success: boolean; message?: string }>(res);
}

export async function apiResetPassword(token: string, password: string) {
  const res = await request('/api/auth/reset-password', { method: 'POST', body: { token, password }, auth: false });
  return json<{ success: boolean; message?: string; error?: string }>(res);
}

export async function apiResendVerification(email: string) {
  const res = await request('/api/auth/resend-verification', { method: 'POST', body: { email }, auth: false });
  return json<{ success: boolean; message?: string }>(res);
}

export async function apiVerifyEmail(token: string) {
  const res = await fetch(`${API_BASE}/api/auth/verify-email/${encodeURIComponent(token)}`);
  return json<{ success: boolean; message?: string; error?: string }>(res);
}

/* GST Invoice PDF */
export async function apiGetInvoice(orderId: string): Promise<Blob | null> {
  const res = await request(`/api/orders/${encodeURIComponent(orderId)}/invoice`);
  if (!res.ok) return null;
  return res.blob();
}

/* ------------------------------------------------------------------ */
/* Products                                                           */
/* ------------------------------------------------------------------ */

export async function apiGetProducts(category?: string) {
  const url = category ? `/api/products?category=${encodeURIComponent(category)}` : '/api/products';
  const res = await request(url, { auth: false });
  const data = await json<{ success: boolean; products: Product[]; count: number }>(res);
  return data?.products ?? [];
}

export async function apiGetProduct(id: string) {
  const res = await request(`/api/products/${encodeURIComponent(id)}`, { auth: false });
  const data = await json<{ success: boolean; product?: Product }>(res);
  return data?.product ?? null;
}

/* ------------------------------------------------------------------ */
/* Cart                                                               */
/* ------------------------------------------------------------------ */

export async function apiGetCart() {
  const res = await request('/api/cart');
  const data = await json<{ success: boolean; cart?: { items: CartItem[] } }>(res);
  return data?.cart?.items ?? [];
}

export async function apiSyncCart(items: CartItem[]) {
  const res = await request('/api/cart/sync', { method: 'POST', body: { items } });
  const data = await json<{ success: boolean; cart?: { items: CartItem[] } }>(res);
  return data?.cart?.items ?? [];
}

export async function apiAddToCart(item: CartItem) {
  // Single atomic server-side upsert — avoids the client read-modify-sync race
  // that lost items under rapid "Add to Cart" clicks.
  const res = await request('/api/cart/add', { method: 'POST', body: item });
  const data = await json<any>(res);
  if (!res.ok || !data?.success) {
    throw new Error((data as any)?.error || 'Failed to add to cart');
  }
  return (data?.cart?.items ?? []) as CartItem[];
}

export async function apiUpdateQuantity(cartItemId: string, newQty: number) {
  const current = await apiGetCart();
  const next = current.map((i) =>
    i.cartItemId === cartItemId ? { ...i, quantity: Math.max(1, newQty) } : i
  );
  return apiSyncCart(next);
}

export async function apiRemoveFromCart(cartItemId: string) {
  const current = await apiGetCart();
  const next = current.filter((i) => i.cartItemId !== cartItemId);
  return apiSyncCart(next);
}

/* ------------------------------------------------------------------ */
/* Wishlist                                                           */
/* ------------------------------------------------------------------ */

export async function apiGetWishlist(): Promise<string[]> {
  const res = await request('/api/wishlist');
  const data = await json<{ success: boolean; wishlist?: string[] }>(res);
  return data?.wishlist ?? [];
}

export async function apiSyncWishlist(productIds: string[]) {
  const res = await request('/api/wishlist/sync', { method: 'POST', body: { wishlist: productIds } });
  const data = await json<{ success: boolean; wishlist?: string[] }>(res);
  return data?.wishlist ?? [];
}

export async function apiToggleWishlist(productId: string) {
  const current = await apiGetWishlist();
  const next = current.includes(productId)
    ? current.filter((id) => id !== productId)
    : [...current, productId];
  return apiSyncWishlist(next);
}

/* ------------------------------------------------------------------ */
/* Orders                                                             */
/* ------------------------------------------------------------------ */

export async function apiGetOrders(): Promise<Order[]> {
  const res = await request('/api/orders');
  const data = await json<{ success: boolean; orders?: Order[] }>(res);
  return data?.orders ?? [];
}

export async function apiGetOrder(orderId: string) {
  const res = await request(`/api/orders/${encodeURIComponent(orderId)}`);
  const data = await json<{ success: boolean; order?: Order }>(res);
  return data?.order ?? null;
}

export async function apiTrackOrder(orderId: string) {
  const res = await fetch(`${API_BASE}/api/orders/track/${encodeURIComponent(orderId)}`);
  return json<{ success: boolean; order?: Order }>(res);
}

export async function apiCreateOrder(orderDetails: any, paymentMethod: 'razorpay' | 'cod' = 'razorpay') {
  const res = await request('/api/orders', {
    method: 'POST',
    body: { orderDetails, paymentMethod },
  });
  const data = await json<{ success: boolean; order?: Order; error?: string }>(res);
  if (!res.ok || !data?.success) {
    throw new Error(data?.error || 'Failed to create order');
  }
  return data.order as Order;
}

export async function apiUpdateOrderStatus(orderId: string, status: Order['orderStatus']) {
  const res = await request(`/api/orders/${encodeURIComponent(orderId)}/status`, {
    method: 'PATCH',
    body: { orderStatus: status },
  });
  const data = await json<{ success: boolean; order?: Order; error?: string }>(res);
  if (!res.ok || !data?.success) {
    throw new Error(data?.error || 'Failed to update order status');
  }
  return data.order as Order;
}

export async function apiCancelOrder(orderId: string) {
  const res = await request(`/api/orders/${encodeURIComponent(orderId)}/cancel`, {
    method: 'POST',
  });
  const data = await json<{ success: boolean; order?: Order; error?: string }>(res);
  if (!res.ok || !data?.success) {
    throw new Error(data?.error || 'Failed to cancel order');
  }
  return data.order as Order;
}

export async function apiAdminUpdateOrderStatus(orderId: string, status: Order['orderStatus']) {
  return apiUpdateOrderStatus(orderId, status);
}

/* ------------------------------------------------------------------ */
/* Coupons                                                            */
/* ------------------------------------------------------------------ */

export async function apiValidateCoupon(code: string, subtotal: number) {
  const res = await request('/api/coupons/validate', {
    method: 'POST',
    body: { code, subtotal },
  });
  const data = await json<{ success: boolean; coupon?: Coupon; discountAmount?: number; error?: string }>(res);
  if (!res.ok || !data?.success) {
    throw new Error(data?.error || 'Invalid coupon code');
  }
  return data;
}

/* ------------------------------------------------------------------ */
/* Reviews                                                            */
/* ------------------------------------------------------------------ */

export async function apiGetReviews(productId: string): Promise<Review[]> {
  const res = await request(`/api/reviews/${encodeURIComponent(productId)}`, { auth: false });
  const data = await json<{ success: boolean; reviews?: Review[] }>(res);
  return data?.reviews ?? [];
}

export async function apiCreateReview(productId: string, rating: number, comment: string, animeTitle?: string) {
  const res = await request('/api/reviews', {
    method: 'POST',
    body: { productId, rating, comment, animeTitle },
  });
  const data = await json<{ success: boolean; review?: Review; error?: string }>(res);
  if (!res.ok || !data?.success) {
    throw new Error(data?.error || 'Failed to submit review');
  }
  return data.review as Review;
}

/* ------------------------------------------------------------------ */
/* Coupons (admin CRUD)                                               */
/* ------------------------------------------------------------------ */

export async function apiAdminGetCoupons() {
  const res = await request('/api/admin/coupons');
  const data = await json<{ success: boolean; coupons?: Coupon[] }>(res);
  return data?.coupons ?? [];
}

export async function apiAdminCreateCoupon(coupon: Coupon) {
  const res = await request('/api/admin/coupons', { method: 'POST', body: coupon });
  const data = await json<{ success: boolean; coupon?: Coupon; error?: string }>(res);
  if (!res.ok || !data?.success) throw new Error(data?.error || 'Failed to create coupon');
  return data.coupon as Coupon;
}

export async function apiAdminUpdateCoupon(code: string, updates: Partial<Coupon>) {
  const res = await request(`/api/admin/coupons/${encodeURIComponent(code)}`, {
    method: 'PUT',
    body: updates,
  });
  const data = await json<{ success: boolean; coupon?: Coupon; error?: string }>(res);
  if (!res.ok || !data?.success) throw new Error(data?.error || 'Failed to update coupon');
  return data.coupon as Coupon;
}

export async function apiAdminDeleteCoupon(code: string) {
  const res = await request(`/api/admin/coupons/${encodeURIComponent(code)}`, { method: 'DELETE' });
  const data = await json<{ success: boolean; error?: string }>(res);
  if (!res.ok || !data?.success) throw new Error(data?.error || 'Failed to delete coupon');
  return true;
}

/* ------------------------------------------------------------------ */
/* Newsletter                                                         */
/* ------------------------------------------------------------------ */

export async function apiNewsletterSubscribe(email: string) {
  const res = await request('/api/newsletter', { method: 'POST', body: { email } });
  return json<{ success: boolean; message?: string }>(res);
}

/* ------------------------------------------------------------------ */
/* Admin: Orders                                                      */
/* ------------------------------------------------------------------ */

export async function apiAdminGetOrders() {
  const res = await request('/api/admin/orders');
  const data = await json<{ success: boolean; orders?: Order[] }>(res);
  return data?.orders ?? [];
}

/* ------------------------------------------------------------------ */
/* Admin: Products                                                    */
/* ------------------------------------------------------------------ */

export async function apiAdminGetProducts() {
  const res = await request('/api/admin/products');
  const data = await json<{ success: boolean; products?: Product[] }>(res);
  return data?.products ?? [];
}

export async function apiAdminCreateProduct(product: Omit<Product, 'id'>) {
  const res = await request('/api/admin/products', { method: 'POST', body: product });
  const data = await json<{ success: boolean; product?: Product; error?: string }>(res);
  if (!res.ok || !data?.success) throw new Error(data?.error || 'Failed to create product');
  return data.product as Product;
}

export async function apiAdminUpdateProduct(id: string, updates: Partial<Product>) {
  const res = await request(`/api/admin/products/${encodeURIComponent(id)}`, {
    method: 'PUT',
    body: updates,
  });
  const data = await json<{ success: boolean; product?: Product; error?: string }>(res);
  if (!res.ok || !data?.success) throw new Error(data?.error || 'Failed to update product');
  return data.product as Product;
}

export async function apiAdminDeleteProduct(id: string) {
  const res = await request(`/api/admin/products/${encodeURIComponent(id)}`, { method: 'DELETE' });
  const data = await json<{ success: boolean; error?: string }>(res);
  if (!res.ok || !data?.success) throw new Error(data?.error || 'Failed to delete product');
  return true;
}

/* ------------------------------------------------------------------ */
/* Admin: Users                                                       */
/* ------------------------------------------------------------------ */

export async function apiAdminGetUsers() {
  const res = await request('/api/admin/users');
  const data = await json<{ success: boolean; users?: any[] }>(res);
  return data?.users ?? [];
}

export async function apiAdminUpdateUserRole(id: string, role: 'admin' | 'customer') {
  const res = await request(`/api/admin/users/${encodeURIComponent(id)}/role`, {
    method: 'PUT',
    body: { role },
  });
  const data = await json<{ success: boolean; user?: any; error?: string }>(res);
  if (!res.ok || !data?.success) throw new Error(data?.error || 'Failed to update user role');
  return data.user;
}

/* ------------------------------------------------------------------ */
/* Admin: Stats                                                       */
/* ------------------------------------------------------------------ */

export async function apiAdminGetStats() {
  const res = await request('/api/admin/stats');
  const data = await json<{ success: boolean; stats?: any }>(res);
  return data?.stats ?? {};
}

/* ------------------------------------------------------------------ */
/* Admin: Newsletter                                                  */
/* ------------------------------------------------------------------ */

export async function apiAdminGetNewsletter() {
  const res = await request('/api/admin/newsletter');
  const data = await json<{ success: boolean; emails?: string[]; count?: number }>(res);
  return { emails: data?.emails ?? [], count: data?.count ?? 0 };
}

/* ------------------------------------------------------------------ */
/* Admin: Reviews                                                     */
/* ------------------------------------------------------------------ */

export async function apiAdminGetReviews() {
  const res = await request('/api/admin/reviews');
  const data = await json<{ success: boolean; reviews?: Review[] }>(res);
  return data?.reviews ?? [];
}

export async function apiAdminDeleteReview(id: string) {
  const res = await request(`/api/admin/reviews/${encodeURIComponent(id)}`, { method: 'DELETE' });
  const data = await json<{ success: boolean; error?: string }>(res);
  if (!res.ok || !data?.success) throw new Error(data?.error || 'Failed to delete review');
  return true;
}

/* ------------------------------------------------------------------ */
/* Admin: Settings                                                    */
/* ------------------------------------------------------------------ */

export async function apiAdminGetSettings() {
  const res = await request('/api/admin/settings');
  const data = await json<{ success: boolean; settings?: any }>(res);
  return data?.settings ?? {};
}

export async function apiAdminUpdateSettings(key: string, value: unknown) {
  const res = await request('/api/admin/settings', { method: 'PUT', body: { key, value } });
  const data = await json<{ success: boolean; error?: string }>(res);
  if (!res.ok || !data?.success) throw new Error(data?.error || 'Failed to update settings');
  return true;
}

/* ------------------------------------------------------------------ */
/* Razorpay                                                           */
/* ------------------------------------------------------------------ */

export async function apiRazorpayCreateOrder(amount: number, receipt?: string) {
  const res = await request('/api/razorpay/create-order', { method: 'POST', body: { amount, receipt } });
  return json<{ success: boolean; order?: any; key?: string }>(res);
}

export async function apiRazorpayVerify(paymentId: string, orderDetails: any) {
  const res = await request('/api/razorpay/verify', {
    method: 'POST',
    body: { razorpay_payment_id: paymentId, orderDetails },
  });
  return json<{ success: boolean; order?: Order; message?: string }>(res);
}

/* ------------------------------------------------------------------ */
/* Shipping                                                           */
/* ------------------------------------------------------------------ */

export async function apiCheckPincode(pincode: string) {
  const res = await request('/api/shipping/check-pincode', {
    method: 'POST',
    body: { pincode },
  });
  return json<{
    success: boolean;
    serviceable: boolean;
    pincode: string;
    cityTier: string;
    estimatedDeliveryDays: number;
    codAvailable: boolean;
    courierName: string;
  }>(res);
}

/* ------------------------------------------------------------------ */
/* Custom upload                                                      */
/* ------------------------------------------------------------------ */

export async function apiCustomUpload(imageData: string) {
  const res = await request('/api/custom-upload', { method: 'POST', body: { imageData } });
  return json<{ success: boolean; url?: string }>(res);
}

export async function apiCustomUploadFile(file: File) {
  const formData = new FormData();
  formData.append('artwork', file);
  const token = getToken();
  const headers: Record<string, string> = {};
  if (token) headers['Authorization'] = `Bearer ${token}`;
  const res = await fetch(`${import.meta.env.VITE_API_BASE || ''}/api/custom-upload`, {
    method: 'POST',
    headers,
    body: formData,
  });
  return json<{ success: boolean; url?: string; filename?: string; size?: number }>(res);
}

/* ------------------------------------------------------------------ */
/* Exposed auth helpers                                               */
/* ------------------------------------------------------------------ */

export { getToken, getUser };
