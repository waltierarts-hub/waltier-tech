import path from 'path';
import fs from 'fs';
import bcrypt from 'bcryptjs';
import { Pool } from 'pg';
import dotenv from 'dotenv';
import { SAMPLE_PRODUCTS, SAMPLE_REVIEWS, SAMPLE_COUPONS } from './src/data/mockData';

dotenv.config();

const DATABASE_URL = process.env.DATABASE_URL;

export type CartItem = {
  cartItemId: string;
  productId: string;
  name: string;
  image: string;
  price: number;
  size: 'A4' | 'A3' | 'A3+';
  finish: string;
  frame?: string;
  quantity: number;
  isCustom?: boolean;
  customImageUrl?: string;
};

export type Order = {
  id: string;
  orderNumber: string;
  userId?: string;
  customerName: string;
  email: string;
  phone: string;
  address: {
    street: string;
    city: string;
    state: string;
    pincode: string;
    country: string;
  };
  items: CartItem[];
  subtotal: number;
  discount: number;
  shippingCharge: number;
  total: number;
  paymentMethod: 'razorpay' | 'cod' | 'upi' | 'card';
  paymentId?: string;
  orderStatus: 'Processing' | 'Printing & Packed' | 'Dispatched' | 'Out for Delivery' | 'Delivered' | 'Cancelled';
  shiprocketAwb?: string;
  createdAt: string;
};

export type DbUser = {
  id: string;
  name: string;
  email: string;
  password: string;
  role: 'admin' | 'customer';
  phone: string;
  addresses: any[];
  gstNumber?: string;
  emailVerified?: boolean;
  createdAt: string;
};

export type Coupon = {
  code: string;
  discountPercent: number;
  minOrderAmount: number;
  description: string;
};

export type Review = {
  id: string;
  productId?: string;
  customerName: string;
  rating: number;
  comment: string;
  date: string;
  verified: boolean;
  animeTitle?: string;
};

export type Product = {
  id: string;
  name: string;
  category: string;
  anime: string;
  price: number;
  originalPrice: number;
  rating: number;
  reviewsCount: number;
  images: string[];
  description: string;
  features: string[];
  inStock: boolean;
  stockQuantity?: number;
  isBestseller?: boolean;
  isFeatured?: boolean;
  tags: string[];
  sizes: { name: string; price: number; dimensions: string }[];
  finishes: { id: string; name: string; priceExtra: number }[];
  frames?: { id: string; name: string; priceExtra: number }[];
};

export interface Storage {
  health(): Promise<{ status: string; products: number }>;
  seed(): Promise<void>;
  /* Auth */
  getUserByEmail(email: string): Promise<DbUser | null>;
  getUserById(id: string): Promise<DbUser | null>;
  createUser(user: Omit<DbUser, 'password' | 'id' | 'createdAt'> & { password: string }): Promise<DbUser>;
  /* Products */
  getProducts(category?: string): Promise<Product[]>;
  getProduct(id: string): Promise<Product | null>;
  /* Cart */
  getCart(userId: string): Promise<CartItem[]>;
  syncCart(userId: string, items: CartItem[]): Promise<CartItem[]>;
  // Atomically merge a single item into the user's cart (no read-modify-write race).
  addToCart(userId: string, item: CartItem): Promise<CartItem[]>;
  /* Wishlist */
  getWishlist(userId: string): Promise<string[]>;
  syncWishlist(userId: string, productIds: string[]): Promise<string[]>;
  /* Orders */
  getOrders(userId: string): Promise<Order[]>;
  getOrder(orderId: string, userId?: string): Promise<Order | null>;
  createOrder(order: Omit<Order, 'id' | 'orderNumber' | 'createdAt'> & { paymentMethod?: string }): Promise<Order>;
  trackOrder(orderId: string): Promise<Order | null>;
  updateOrderStatus(orderId: string, status: Order['orderStatus']): Promise<Order | null>;
  /* Coupons */
  validateCoupon(code: string, subtotal: number): Promise<{ success: boolean; coupon?: Coupon; discountAmount?: number; error?: string }>;
  /* Reviews */
  getReviews(productId: string): Promise<Review[]>;
  createReview(review: { productId: string; customerName: string; rating: number; comment: string; animeTitle?: string }): Promise<Review>;
  /* Newsletter */
  subscribeNewsletter(email: string): Promise<{ success: boolean; message?: string }>;
  /* Settings */
  getFreeShippingThreshold(): Promise<number>;
  updateSettings(key: string, value: unknown): Promise<void>;
  /* Admin */
  getAllOrders(): Promise<Order[]>;
  getAllProducts(): Promise<Product[]>;
  getAllUsers(): Promise<DbUser[]>;
  /* Product CRUD */
  createProduct(product: Omit<Product, 'id'>): Promise<Product>;
  updateProduct(id: string, updates: Partial<Product>): Promise<Product | null>;
  deleteProduct(id: string): Promise<boolean>;
  /* Stock */
  decrementStock(productId: string, quantity: number): Promise<boolean>;
  incrementStock(productId: string, quantity: number): Promise<boolean>;
  /* Auth tokens */
  createEmailVerificationToken(userId: string, token: string, expiresAt: Date): Promise<void>;
  consumeEmailVerificationToken(token: string): Promise<string | null>;
  createPasswordResetToken(userId: string, token: string, expiresAt: Date): Promise<void>;
  consumePasswordResetToken(token: string): Promise<string | null>;
  /* User profile */
  updateUserGstNumber(userId: string, gstNumber: string): Promise<DbUser | null>;
  updateUserPassword(userId: string, hashedPassword: string): Promise<DbUser | null>;
  markEmailVerified(userId: string): Promise<DbUser | null>;
  /* Address book */
  addUserAddress(userId: string, address: {
    id: string;
    street: string;
    city: string;
    state: string;
    pincode: string;
    country: string;
    isDefault: boolean;
  }): Promise<DbUser | null>;
  updateUserAddress(userId: string, addressId: string, updates: Partial<{
    street: string;
    city: string;
    state: string;
    pincode: string;
    country: string;
    isDefault: boolean;
  }>): Promise<DbUser | null>;
  deleteUserAddress(userId: string, addressId: string): Promise<boolean>;
  setDefaultUserAddress(userId: string, addressId: string): Promise<DbUser | null>;
  /* Coupon CRUD */
  getAllCoupons(): Promise<Coupon[]>;
  createCoupon(coupon: Coupon): Promise<Coupon>;
  updateCoupon(code: string, updates: Partial<Coupon>): Promise<Coupon | null>;
  deleteCoupon(code: string): Promise<boolean>;
  /* Newsletter */
  getAllNewsletter(): Promise<string[]>;
  /* Reviews (moderation) */
  getAllReviews(): Promise<Review[]>;
  deleteReview(id: string): Promise<boolean>;
  /* Users */
  updateUserRole(id: string, role: 'admin' | 'customer'): Promise<DbUser | null>;
}

/* ========================================================================
   PostgreSQL implementation
   ======================================================================== */

function num(value: unknown): number {
  if (value === null || value === undefined) return 0;
  return Number(value);
}

function jsonField(value: unknown): any {
  if (value === null || value === undefined) return null;
  if (typeof value === 'object') return value;
  try {
    return JSON.parse(String(value));
  } catch {
    return null;
  }
}

function rowToProduct(row: any): Product {
  return {
    id: row.id,
    name: row.name,
    category: row.category,
    anime: row.anime,
    price: num(row.price),
    originalPrice: num(row.original_price),
    rating: num(row.rating),
    reviewsCount: num(row.reviews_count),
    images: jsonField(row.images) ?? [],
    description: row.description,
    features: jsonField(row.features) ?? [],
    inStock: row.in_stock !== false,
    stockQuantity: row.stock_quantity ?? null,
    isBestseller: row.is_bestseller === true,
    isFeatured: row.is_featured === true,
    tags: jsonField(row.tags) ?? [],
    sizes: jsonField(row.sizes) ?? [],
    finishes: jsonField(row.finishes) ?? [],
    frames: jsonField(row.frames),
  };
}

function rowToOrder(row: any): Order {
  return {
    id: row.id,
    orderNumber: row.order_number,
    userId: row.user_id,
    customerName: row.customer_name,
    email: row.email,
    phone: row.phone || '',
    address: jsonField(row.address) ?? {},
    items: jsonField(row.items) ?? [],
    subtotal: num(row.subtotal),
    discount: num(row.discount),
    shippingCharge: num(row.shipping_charge),
    total: num(row.total),
    paymentMethod: row.payment_method,
    paymentId: row.payment_id,
    orderStatus: row.order_status,
    shiprocketAwb: row.shiprocket_awb,
    createdAt: row.created_at ? new Date(row.created_at).toISOString() : new Date().toISOString(),
  };
}

function rowToUser(row: any): DbUser {
  return {
    id: row.id,
    name: row.name,
    email: row.email,
    password: row.password,
    role: row.role,
    phone: row.phone || '',
    addresses: jsonField(row.addresses) ?? [],
    gstNumber: row.gst_number || '',
    emailVerified: row.email_verified === true,
    createdAt: row.created_at ? new Date(row.created_at).toISOString() : new Date().toISOString(),
  };
}

export class PgStorage implements Storage {
  private pool: Pool;

  constructor() {
    if (!DATABASE_URL) throw new Error('DATABASE_URL required for PgStorage');
    this.pool = new Pool({
      connectionString: DATABASE_URL,
      ...(process.env.NODE_ENV === 'production' ? { ssl: { rejectUnauthorized: false } } : {}),
    });
  }

  private query(text: string, params?: unknown[]) {
    return this.pool.query(text, params);
  }

  async health() {
    const { rows } = await this.query('SELECT count(*) FROM products');
    return { status: 'ok', products: Number(rows[0].count) };
  }

  async getUserByEmail(email: string) {
    const { rows } = await this.query('SELECT * FROM users WHERE email = $1 LIMIT 1', [email]);
    return rows[0] ? rowToUser(rows[0]) : null;
  }

  async getUserById(id: string) {
    const { rows } = await this.query('SELECT * FROM users WHERE id = $1 LIMIT 1', [id]);
    return rows[0] ? rowToUser(rows[0]) : null;
  }

  async createUser(user: Omit<DbUser, 'password'> & { password: string }) {
    const id = 'uid_' + Math.random().toString(36).substring(2, 10);
    const hashed = await bcrypt.hash(user.password, 10);
    const now = new Date().toISOString();
    await this.query(
      `INSERT INTO users (id, name, email, password, role, phone, addresses, created_at)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8)`,
      [id, user.name, user.email, hashed, user.role, user.phone, JSON.stringify(user.addresses), now]
    );
    return { ...user, id, password: hashed, createdAt: now };
  }

  async getProducts(category?: string) {
    let text = 'SELECT * FROM products';
    const params: unknown[] = [];
    if (category) {
      text += ' WHERE category = $1';
      params.push(category);
    }
    text += ' ORDER BY created_at DESC';
    const { rows } = await this.query(text, params);
    return rows.map(rowToProduct);
  }

  async getProduct(id: string) {
    const { rows } = await this.query('SELECT * FROM products WHERE id = $1 LIMIT 1', [id]);
    return rows[0] ? rowToProduct(rows[0]) : null;
  }

  async getCart(userId: string) {
    const { rows } = await this.query(
      'SELECT * FROM cart_items WHERE user_id = $1 ORDER BY created_at DESC',
      [userId]
    );
    return rows.map((r) => ({
      cartItemId: r.cart_item_id,
      productId: r.product_id,
      name: r.name,
      image: r.image,
      price: num(r.price),
      size: r.size,
      finish: r.finish,
      frame: r.frame,
      quantity: num(r.quantity),
      isCustom: r.is_custom === true,
      customImageUrl: r.custom_image_url,
    }));
  }

  async syncCart(userId: string, items: CartItem[]) {
    await this.query('DELETE FROM cart_items WHERE user_id = $1', [userId]);
    for (const item of items) {
      await this.query(
        `INSERT INTO cart_items
         (user_id, cart_item_id, product_id, name, image, price, size, finish, frame, quantity, is_custom, custom_image_url, created_at)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13)`,
        [
          userId, item.cartItemId, item.productId, item.name, item.image, item.price,
          item.size, item.finish, item.frame || null, item.quantity, !!item.isCustom,
          item.customImageUrl || null, new Date().toISOString(),
        ]
      );
    }
    return this.getCart(userId);
  }

  async addToCart(userId: string, item: CartItem) {
    // Atomic upsert: increments quantity when the same cartItemId already exists,
    // so concurrent adds never overwrite each other.
    await this.query(
      `INSERT INTO cart_items
       (user_id, cart_item_id, product_id, name, image, price, size, finish, frame, quantity, is_custom, custom_image_url, created_at)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13)
       ON CONFLICT (user_id, cart_item_id) DO UPDATE
       SET quantity = cart_items.quantity + EXCLUDED.quantity,
           name = EXCLUDED.name,
           price = EXCLUDED.price,
           finish = EXCLUDED.finish,
           frame = EXCLUDED.frame,
           image = EXCLUDED.image`,
      [
        userId, item.cartItemId, item.productId, item.name, item.image, item.price,
        item.size, item.finish, item.frame || null, item.quantity, !!item.isCustom,
        item.customImageUrl || null, new Date().toISOString(),
      ]
    );
    return this.getCart(userId);
  }

  async getWishlist(userId: string) {
    const { rows } = await this.query(
      'SELECT product_id FROM wishlist WHERE user_id = $1 ORDER BY added_at DESC',
      [userId]
    );
    return rows.map((r) => r.product_id);
  }

  async syncWishlist(userId: string, productIds: string[]) {
    await this.query('DELETE FROM wishlist WHERE user_id = $1', [userId]);
    for (const pid of productIds) {
      await this.query(
        'INSERT INTO wishlist (user_id, product_id, added_at) VALUES ($1,$2,$3) ON CONFLICT DO NOTHING',
        [userId, pid, new Date().toISOString()]
      );
    }
    return this.getWishlist(userId);
  }

  async getOrders(userId: string) {
    const { rows } = await this.query(
      'SELECT * FROM orders WHERE user_id = $1 ORDER BY created_at DESC',
      [userId]
    );
    return rows.map(rowToOrder);
  }

  async getAllOrders() {
    const { rows } = await this.query('SELECT * FROM orders ORDER BY created_at DESC');
    return rows.map(rowToOrder);
  }

  async getOrder(orderId: string, userId?: string) {
    let text = 'SELECT * FROM orders WHERE id = $1 OR order_number = $1 OR shiprocket_awb = $1';
    const params: unknown[] = [orderId];
    if (userId) {
      text += ' AND (user_id = $2 OR email = (SELECT email FROM users WHERE id = $2))';
      params.push(userId);
    }
    text += ' LIMIT 1';
    const { rows } = await this.query(text, params);
    return rows[0] ? rowToOrder(rows[0]) : null;
  }

  async createOrder(order: Omit<Order, 'id' | 'orderNumber' | 'createdAt'> & { paymentMethod?: string }) {
    const numRand = Math.floor(100000 + Math.random() * 900000);
    const id = `WLT-${numRand}`;
    const orderNumber = `WLT-${numRand}`;
    const now = new Date().toISOString();
    const paymentMethod: Order['paymentMethod'] = order.paymentMethod || 'razorpay';
    const orderStatus: Order['orderStatus'] = paymentMethod === 'cod' ? 'Processing' : 'Printing & Packed';
    const shiprocketAwb = 'SRWLT' + Math.floor(10000000 + Math.random() * 90000000);
    const paymentId = 'pay_wlt_' + Math.random().toString(36).substring(2, 10);

    await this.query(
      `INSERT INTO orders
       (id, order_number, user_id, customer_name, email, phone, address, items, subtotal, discount, shipping_charge, total,
        payment_method, payment_id, order_status, shiprocket_awb, created_at)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18)`,
      [
        id, orderNumber, order.userId || null, order.customerName, order.email, order.phone,
        JSON.stringify(order.address), JSON.stringify(order.items), order.subtotal, order.discount,
        order.shippingCharge, order.total, paymentMethod, paymentId, orderStatus, shiprocketAwb, now,
      ]
    );
    return {
      id, orderNumber, userId: order.userId, customerName: order.customerName, email: order.email,
      phone: order.phone, address: order.address, items: order.items, subtotal: order.subtotal,
      discount: order.discount, shippingCharge: order.shippingCharge, total: order.total,
      paymentMethod, paymentId, orderStatus, shiprocketAwb, createdAt: now,
    };
  }

  async trackOrder(orderId: string) {
    const cleanId = orderId.trim().toUpperCase();
    const { rows } = await this.query(
      `SELECT * FROM orders
       WHERE UPPER(id) = $1 OR UPPER(order_number) = $1 OR UPPER(shiprocket_awb) = $1
       LIMIT 1`,
      [cleanId]
    );
    if (rows[0]) return rowToOrder(rows[0]);
    return null;
  }

  async updateOrderStatus(orderId: string, status: Order['orderStatus']) {
    const { rows } = await this.query(
      'UPDATE orders SET order_status = $1 WHERE id = $2 OR order_number = $2 RETURNING *',
      [status, orderId]
    );
    return rows[0] ? rowToOrder(rows[0]) : null;
  }

  async validateCoupon(code: string, subtotal: number) {
    const { rows } = await this.query(
      'SELECT * FROM coupons WHERE UPPER(code) = UPPER($1) LIMIT 1',
      [code]
    );
    if (!rows[0]) return { success: false, error: 'Invalid coupon code' };
    const coupon: Coupon = {
      code: rows[0].code,
      discountPercent: num(rows[0].discount_percent),
      minOrderAmount: num(rows[0].min_order_amount),
      description: rows[0].description,
    };
    if (subtotal < coupon.minOrderAmount) {
      return { success: false, error: `Minimum order ₹${coupon.minOrderAmount} required for ${code}` };
    }
    const discountAmount = Math.round((subtotal * coupon.discountPercent) / 100);
    return { success: true, coupon, discountAmount };
  }

  async getReviews(productId: string) {
    const { rows } = await this.query(
      'SELECT * FROM reviews WHERE (product_id = $1 OR product_id IS NULL) ORDER BY created_at DESC',
      [productId]
    );
    return rows.map((r) => ({
      id: r.id,
      productId: r.product_id,
      customerName: r.customer_name,
      rating: num(r.rating),
      comment: r.comment,
      date: r.date,
      verified: r.verified === true,
      animeTitle: r.anime_title,
    }));
  }

  async createReview(review: { productId: string; customerName: string; rating: number; comment: string; animeTitle?: string }) {
    const id = 'rev_' + Math.random().toString(36).substring(2, 10);
    const now = new Date().toISOString();
    await this.query(
      `INSERT INTO reviews (id, product_id, customer_name, rating, comment, date, verified, anime_title, created_at)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9)`,
      [id, review.productId, review.customerName, review.rating, review.comment,
       'just now', true, review.animeTitle || '', now]
    );
    return {
      id, productId: review.productId, customerName: review.customerName, rating: review.rating,
      comment: review.comment, date: 'just now', verified: true, animeTitle: review.animeTitle,
    };
  }

  async subscribeNewsletter(email: string) {
    if (!email || !email.includes('@')) {
      return { success: false, message: 'Enter a valid email address' };
    }
    try {
      await this.query('INSERT INTO newsletter (email, created_at) VALUES ($1, $2) ON CONFLICT DO NOTHING', [email, new Date().toISOString()]);
    } catch {}
    return { success: true, message: 'Subscribed! Use code WALTIER10 for 10% OFF.' };
  }

  async getFreeShippingThreshold() {
    const { rows } = await this.query("SELECT value FROM settings WHERE key = 'free_shipping_threshold' LIMIT 1");
    return rows[0] ? num(rows[0].value) : 599;
  }

  async updateSettings(key: string, value: unknown) {
    await this.query(
      `INSERT INTO settings (key, value) VALUES ($1, $2)
       ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value`,
      [key, JSON.stringify(value)]
    );
  }

  async getAllProducts() {
    return this.getProducts();
  }

  async getAllUsers() {
    const { rows } = await this.query('SELECT * FROM users ORDER BY created_at DESC');
    return rows.map(rowToUser);
  }

  /* ====================== Product CRUD (PgStorage) ====================== */

  async createProduct(product: Omit<Product, 'id'>) {
    const id = 'wlt_' + Math.random().toString(36).substring(2, 10);
    const now = new Date().toISOString();
    await this.query(
      `INSERT INTO products
       (id, name, category, anime, price, original_price, rating, reviews_count, images, description, features, in_stock, is_bestseller, is_featured, tags, sizes, finishes, frames, created_at)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18,$19)`,
      [
        id, product.name, product.category, product.anime, product.price, product.originalPrice,
        product.rating, product.reviewsCount, JSON.stringify(product.images), product.description,
        JSON.stringify(product.features), product.inStock, !!product.isBestseller, !!product.isFeatured,
        JSON.stringify(product.tags), JSON.stringify(product.sizes), JSON.stringify(product.finishes),
        product.frames ? JSON.stringify(product.frames) : null, now,
      ]
    );
    return { ...product, id };
  }

  async updateProduct(id: string, updates: Partial<Product>) {
    const fields: string[] = [];
    const params: unknown[] = [];
    let idx = 1;

    const setIf = (key: string, col: string, value: unknown) => {
      if (value !== undefined) {
        fields.push(`${col} = $${idx++}`);
        params.push(value);
      }
    };

    setIf('name', 'name', updates.name);
    setIf('category', 'category', updates.category);
    setIf('anime', 'anime', updates.anime);
    setIf('price', 'price', updates.price);
    setIf('originalPrice', 'original_price', updates.originalPrice);
    setIf('rating', 'rating', updates.rating);
    setIf('reviewsCount', 'reviews_count', updates.reviewsCount);
    setIf('images', 'images', updates.images !== undefined ? JSON.stringify(updates.images) : undefined);
    setIf('description', 'description', updates.description);
    setIf('features', 'features', updates.features !== undefined ? JSON.stringify(updates.features) : undefined);
    setIf('inStock', 'in_stock', updates.inStock);
    setIf('isBestseller', 'is_bestseller', updates.isBestseller);
    setIf('isFeatured', 'is_featured', updates.isFeatured);
    setIf('tags', 'tags', updates.tags !== undefined ? JSON.stringify(updates.tags) : undefined);
    setIf('sizes', 'sizes', updates.sizes !== undefined ? JSON.stringify(updates.sizes) : undefined);
    setIf('finishes', 'finishes', updates.finishes !== undefined ? JSON.stringify(updates.finishes) : undefined);
    setIf('frames', 'frames', updates.frames !== undefined ? (updates.frames ? JSON.stringify(updates.frames) : null) : undefined);

    if (fields.length === 0) {
      return this.getProduct(id);
    }

    params.push(id);
    const text = `UPDATE products SET ${fields.join(', ')} WHERE id = $${idx} RETURNING *`;
    const { rows } = await this.query(text, params);
    return rows[0] ? rowToProduct(rows[0]) : null;
  }

  async deleteProduct(id: string) {
    const { rowCount } = await this.query('DELETE FROM products WHERE id = $1', [id]);
    return (rowCount ?? 0) > 0;
  }

  /* ====================== Coupon CRUD (PgStorage) ====================== */

  async getAllCoupons() {
    const { rows } = await this.query('SELECT * FROM coupons ORDER BY code ASC');
    return rows.map((r) => ({
      code: r.code,
      discountPercent: num(r.discount_percent),
      minOrderAmount: num(r.min_order_amount),
      description: r.description,
    }));
  }

  async createCoupon(coupon: Coupon) {
    await this.query(
      `INSERT INTO coupons (code, discount_percent, min_order_amount, description)
       VALUES ($1,$2,$3,$4)
       ON CONFLICT (code) DO UPDATE SET discount_percent = EXCLUDED.discount_percent, min_order_amount = EXCLUDED.min_order_amount, description = EXCLUDED.description`,
      [coupon.code, coupon.discountPercent, coupon.minOrderAmount, coupon.description]
    );
    return coupon;
  }

  async updateCoupon(code: string, updates: Partial<Coupon>) {
    const fields: string[] = [];
    const params: unknown[] = [];
    let idx = 1;

    if (updates.discountPercent !== undefined) { fields.push(`discount_percent = $${idx++}`); params.push(updates.discountPercent); }
    if (updates.minOrderAmount !== undefined) { fields.push(`min_order_amount = $${idx++}`); params.push(updates.minOrderAmount); }
    if (updates.description !== undefined) { fields.push(`description = $${idx++}`); params.push(updates.description); }

    if (fields.length === 0) {
      const { rows } = await this.query('SELECT * FROM coupons WHERE UPPER(code) = UPPER($1) LIMIT 1', [code]);
      return rows[0] ? { code: rows[0].code, discountPercent: num(rows[0].discount_percent), minOrderAmount: num(rows[0].min_order_amount), description: rows[0].description } : null;
    }

    params.push(code);
    const text = `UPDATE coupons SET ${fields.join(', ')} WHERE UPPER(code) = UPPER($${idx}) RETURNING *`;
    const { rows } = await this.query(text, params);
    if (!rows[0]) return null;
    return { code: rows[0].code, discountPercent: num(rows[0].discount_percent), minOrderAmount: num(rows[0].min_order_amount), description: rows[0].description };
  }

  async deleteCoupon(code: string) {
    const { rowCount } = await this.query('DELETE FROM coupons WHERE UPPER(code) = UPPER($1)', [code]);
    return (rowCount ?? 0) > 0;
  }

  /* ====================== Newsletter (PgStorage) ====================== */

  async getAllNewsletter() {
    const { rows } = await this.query('SELECT email FROM newsletter ORDER BY created_at DESC');
    return rows.map((r) => r.email);
  }

  /* ====================== Reviews moderation (PgStorage) ====================== */

  async getAllReviews() {
    const { rows } = await this.query('SELECT * FROM reviews ORDER BY created_at DESC');
    return rows.map((r) => ({
      id: r.id,
      productId: r.product_id,
      customerName: r.customer_name,
      rating: num(r.rating),
      comment: r.comment,
      date: r.date,
      verified: r.verified === true,
      animeTitle: r.anime_title,
    }));
  }

  async deleteReview(id: string) {
    const { rowCount } = await this.query('DELETE FROM reviews WHERE id = $1', [id]);
    return (rowCount ?? 0) > 0;
  }

  /* ====================== Users (PgStorage) ====================== */

  async updateUserRole(id: string, role: 'admin' | 'customer') {
    const { rows } = await this.query(
      'UPDATE users SET role = $1 WHERE id = $2 RETURNING *',
      [role, id]
    );
    return rows[0] ? rowToUser(rows[0]) : null;
  }

  /* ====================== Stock (PgStorage) ====================== */

  async decrementStock(productId: string, quantity: number) {
    const { rowCount } = await this.query(
      `UPDATE products SET stock_quantity = stock_quantity - $1, in_stock = (stock_quantity - $1 > 0)
       WHERE id = $2 AND stock_quantity >= $3`,
      [quantity, productId, quantity]
    );
    return (rowCount ?? 0) > 0;
  }

  async incrementStock(productId: string, quantity: number) {
    const { rowCount } = await this.query(
      `UPDATE products SET stock_quantity = stock_quantity + $1, in_stock = TRUE WHERE id = $2`,
      [quantity, productId]
    );
    return (rowCount ?? 0) > 0;
  }

  /* ====================== Auth tokens (PgStorage) ====================== */

  async createEmailVerificationToken(userId: string, token: string, expiresAt: Date) {
    await this.query(
      `INSERT INTO email_verification_tokens (user_id, token, expires_at)
       VALUES ($1, $2, $3)`,
      [userId, token, expiresAt]
    );
  }

  async consumeEmailVerificationToken(token: string) {
    const { rows } = await this.query(
      `SELECT user_id FROM email_verification_tokens
       WHERE token = $1 AND expires_at > NOW()
       LIMIT 1`,
      [token]
    );
    if (!rows[0]) return null;
    await this.query('DELETE FROM email_verification_tokens WHERE token = $1', [token]);
    return rows[0].user_id;
  }

  async createPasswordResetToken(userId: string, token: string, expiresAt: Date) {
    await this.query(
      `INSERT INTO password_reset_tokens (user_id, token, expires_at)
       VALUES ($1, $2, $3)`,
      [userId, token, expiresAt]
    );
  }

  async consumePasswordResetToken(token: string) {
    const { rows } = await this.query(
      `SELECT user_id FROM password_reset_tokens
       WHERE token = $1 AND expires_at > NOW()
       LIMIT 1`,
      [token]
    );
    if (!rows[0]) return null;
    await this.query('DELETE FROM password_reset_tokens WHERE token = $1', [token]);
    return rows[0].user_id;
  }

  /* ====================== User profile (PgStorage) ====================== */

  async updateUserGstNumber(userId: string, gstNumber: string) {
    const { rows } = await this.query(
      'UPDATE users SET gst_number = $1 WHERE id = $2 RETURNING *',
      [gstNumber, userId]
    );
    return rows[0] ? rowToUser(rows[0]) : null;
  }

  async updateUserPassword(userId: string, hashedPassword: string) {
    const { rows } = await this.query(
      'UPDATE users SET password = $1 WHERE id = $2 RETURNING *',
      [hashedPassword, userId]
    );
    return rows[0] ? rowToUser(rows[0]) : null;
  }

  async markEmailVerified(userId: string) {
    const { rows } = await this.query(
      'UPDATE users SET email_verified = $1 WHERE id = $2 RETURNING *',
      [true, userId]
    );
    return rows[0] ? rowToUser(rows[0]) : null;
  }

  /* ====================== Address book (PgStorage) ====================== */

  async addUserAddress(userId: string, address: {
    id: string;
    street: string;
    city: string;
    state: string;
    pincode: string;
    country: string;
    isDefault: boolean;
  }) {
    const { rows } = await this.query('SELECT * FROM users WHERE id = $1 LIMIT 1', [userId]);
    if (!rows[0]) return null;
    const user = rowToUser(rows[0]);
    const addresses: any[] = user.addresses || [];
    if (address.isDefault) {
      addresses.forEach((a) => { a.isDefault = false; });
    }
    addresses.push(address);
    const { rows: updated } = await this.query(
      'UPDATE users SET addresses = $1 WHERE id = $2 RETURNING *',
      [JSON.stringify(addresses), userId]
    );
    return updated[0] ? rowToUser(updated[0]) : null;
  }

  async updateUserAddress(userId: string, addressId: string, updates: Partial<{
    street: string;
    city: string;
    state: string;
    pincode: string;
    country: string;
    isDefault: boolean;
  }>) {
    const { rows } = await this.query('SELECT * FROM users WHERE id = $1 LIMIT 1', [userId]);
    if (!rows[0]) return null;
    const user = rowToUser(rows[0]);
    const addresses: any[] = user.addresses || [];
    const idx = addresses.findIndex((a) => a.id === addressId);
    if (idx === -1) return null;
    if (updates.isDefault) {
      addresses.forEach((a) => { a.isDefault = false; });
    }
    addresses[idx] = { ...addresses[idx], ...updates };
    const { rows: updated } = await this.query(
      'UPDATE users SET addresses = $1 WHERE id = $2 RETURNING *',
      [JSON.stringify(addresses), userId]
    );
    return updated[0] ? rowToUser(updated[0]) : null;
  }

  async deleteUserAddress(userId: string, addressId: string): Promise<boolean> {
    const { rows } = await this.query('SELECT * FROM users WHERE id = $1 LIMIT 1', [userId]);
    if (!rows[0]) return false;
    const user = rowToUser(rows[0]);
    const addresses: any[] = user.addresses || [];
    const before = addresses.length;
    const next = addresses.filter((a) => a.id !== addressId);
    if (next.length === before) return false;
    await this.query(
      'UPDATE users SET addresses = $1 WHERE id = $2',
      [JSON.stringify(next), userId]
    );
    return true;
  }

  async setDefaultUserAddress(userId: string, addressId: string) {
    const { rows } = await this.query('SELECT * FROM users WHERE id = $1 LIMIT 1', [userId]);
    if (!rows[0]) return null;
    const user = rowToUser(rows[0]);
    const addresses: any[] = user.addresses || [];
    const target = addresses.find((a) => a.id === addressId);
    if (!target) return null;
    addresses.forEach((a) => { a.isDefault = a.id === addressId; });
    const { rows: updated } = await this.query(
      'UPDATE users SET addresses = $1 WHERE id = $2 RETURNING *',
      [JSON.stringify(addresses), userId]
    );
    return updated[0] ? rowToUser(updated[0]) : null;
  }

  async seed() {
    // Auth token tables (for email verification & password reset)
    await this.query(
      `CREATE TABLE IF NOT EXISTS email_verification_tokens (
        id SERIAL PRIMARY KEY,
        user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        token TEXT NOT NULL,
        expires_at TIMESTAMP NOT NULL,
        created_at TIMESTAMP NOT NULL DEFAULT NOW()
      )`
    );
    await this.query(
      `CREATE TABLE IF NOT EXISTS password_reset_tokens (
        id SERIAL PRIMARY KEY,
        user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        token TEXT NOT NULL,
        expires_at TIMESTAMP NOT NULL,
        created_at TIMESTAMP NOT NULL DEFAULT NOW()
      )`
    );

    // Users
    const { rows: existingUsers } = await this.query('SELECT id FROM users LIMIT 1');
    if (existingUsers.length === 0) {
      const now = new Date().toISOString();
      const adminPw = await bcrypt.hash('admin123', 10);
      const customerPw = await bcrypt.hash('customer123', 10);
      await this.query(
        `INSERT INTO users (id, name, email, password, role, phone, addresses, created_at)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8), ($9,$10,$11,$12,$13,$14,$15,$16)`,
        [
          'uid_admin_001', 'WALTIER Studio Admin', 'admin@waltier.in', adminPw, 'admin',
          '+91 98765 43210', JSON.stringify([{ id: 'addr_1', street: '42, Indiranagar 100 Feet Road', city: 'Bengaluru', state: 'Karnataka', pincode: '560038', country: 'India', isDefault: true }]), now,
          'uid_customer_001', 'Aarav Kulkarni', 'aarav@example.com', customerPw, 'customer',
          '+91 98765 43210', JSON.stringify([{ id: 'addr_1', street: '42, Indiranagar 100 Feet Road', city: 'Bengaluru', state: 'Karnataka', pincode: '560038', country: 'India', isDefault: true }]), now,
        ]
      );
    }

    const { rows: existingCoupons } = await this.query('SELECT code FROM coupons LIMIT 1');
    if (existingCoupons.length === 0) {
      for (const c of SAMPLE_COUPONS) {
        await this.query(
          `INSERT INTO coupons (code, discount_percent, min_order_amount, description) VALUES ($1,$2,$3,$4)`,
          [c.code, c.discountPercent, c.minOrderAmount, c.description]
        );
      }
    }

    const { rows: existingProducts } = await this.query('SELECT id FROM products LIMIT 1');
    if (existingProducts.length === 0) {
      for (const p of SAMPLE_PRODUCTS) {
        await this.query(
          `INSERT INTO products
           (id, name, category, anime, price, original_price, rating, reviews_count, images, description, features, in_stock, is_bestseller, is_featured, tags, sizes, finishes, frames, created_at)
           VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18,$19)`,
          [
            p.id, p.name, p.category, p.anime, p.price, p.originalPrice, p.rating, p.reviewsCount,
            JSON.stringify(p.images), p.description, JSON.stringify(p.features), p.inStock,
            !!p.isBestseller, !!p.isFeatured, JSON.stringify(p.tags), JSON.stringify(p.sizes),
            JSON.stringify(p.finishes), p.frames ? JSON.stringify(p.frames) : null, new Date().toISOString(),
          ]
        );
      }
    }

    const { rows: existingReviews } = await this.query('SELECT id FROM reviews LIMIT 1');
    if (existingReviews.length === 0) {
      for (const r of SAMPLE_REVIEWS) {
        await this.query(
          `INSERT INTO reviews (id, product_id, customer_name, rating, comment, date, verified, anime_title, created_at)
           VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9)`,
          [r.id, null, r.customerName, r.rating, r.comment, r.date, r.verified, r.animeTitle || '', new Date().toISOString()]
        );
      }
    }

    const { rows: existingSettings } = await this.query("SELECT key FROM settings WHERE key='free_shipping_threshold' LIMIT 1");
    if (existingSettings.length === 0) {
      await this.query("INSERT INTO settings (key, value) VALUES ($1,$2)", ['free_shipping_threshold', '599']);
    }
  }
}

/* ========================================================================
   File-based (db.json) implementation — existing behaviour preserved
   ======================================================================== */

const DB_PATH = path.resolve(import.meta.dirname, 'db.json');

interface RawDb {
  users: any[];
  products: any[];
  reviews: any[];
  coupons: any[];
  orders: Order[];
  cart: Record<string, { items: CartItem[] }>;
  wishlist: Record<string, string[]>;
  newsletter: string[];
  settings: { freeShippingThreshold: number };
  emailVerificationTokens: any[];
  passwordResetTokens: any[];
  createdAt: string;
}

function emptyDb(): RawDb {
  return {
    users: [], products: [], reviews: [], coupons: [],
    orders: [], cart: {}, wishlist: {}, newsletter: [],
    settings: { freeShippingThreshold: 599 },
    emailVerificationTokens: [], passwordResetTokens: [],
    createdAt: new Date().toISOString(),
  };
}

function readDb(): RawDb {
  try {
    if (!fs.existsSync(DB_PATH)) return emptyDb();
    const raw = fs.readFileSync(DB_PATH, 'utf-8');
    const db = JSON.parse(raw);
    return {
      users: db.users || [], products: db.products || [], reviews: db.reviews || [],
      coupons: db.coupons || [], orders: db.orders || [], cart: db.cart || {},
      wishlist: db.wishlist || {}, newsletter: db.newsletter || [],
      settings: db.settings || { freeShippingThreshold: 599 },
      emailVerificationTokens: db.emailVerificationTokens || [],
      passwordResetTokens: db.passwordResetTokens || [],
      createdAt: db.createdAt || new Date().toISOString(),
    };
  } catch {
    return emptyDb();
  }
}

let fileDb = readDb();

function persistFile() {
  fs.writeFileSync(DB_PATH, JSON.stringify(fileDb, null, 2));
}

export class FileStorage implements Storage {
  async health() {
    return { status: 'ok', products: fileDb.products.length };
  }

  async getUserByEmail(email: string) {
    return fileDb.users.find((u: any) => u.email === email) || null;
  }

  async getUserById(id: string) {
    return fileDb.users.find((u: any) => u.id === id) || null;
  }

  async createUser(user: Omit<DbUser, 'password'> & { password: string }) {
    const id = 'uid_' + Math.random().toString(36).substring(2, 10);
    const hashed = await bcrypt.hash(user.password, 10);
    const newUser: DbUser = {
      ...user, id, password: hashed, role: user.role, phone: user.phone, addresses: user.addresses,
      createdAt: new Date().toISOString(),
    };
    fileDb.users.push(newUser);
    fileDb.cart[id] = { items: [] };
    fileDb.wishlist[id] = [];
    persistFile();
    return newUser;
  }

  async getProducts(category?: string) {
    let result = fileDb.products;
    if (category) result = result.filter((p: any) => p.category === category);
    return result;
  }

  async getProduct(id: string) {
    return fileDb.products.find((p: any) => p.id === id) || null;
  }

  async getCart(userId: string) {
    return (fileDb.cart[userId]?.items || []) as CartItem[];
  }

  async syncCart(userId: string, items: CartItem[]) {
    fileDb.cart[userId] = { items };
    persistFile();
    return items;
  }

  async addToCart(userId: string, item: CartItem) {
    // Synchronous read-modify-write with no yielding await between read and write,
    // so concurrent adds within the single file process cannot clobber each other.
    const current = (fileDb.cart[userId] && fileDb.cart[userId].items) || [];
    const existingIndex = current.findIndex((i: CartItem) => i.cartItemId === item.cartItemId);
    let next: CartItem[];
    if (existingIndex > -1) {
      next = current.map((i: CartItem) =>
        i.cartItemId === item.cartItemId ? { ...i, quantity: i.quantity + item.quantity } : i
      );
    } else {
      next = [item, ...current];
    }
    fileDb.cart[userId] = { items: next };
    persistFile();
    return next;
  }

  async getWishlist(userId: string) {
    return fileDb.wishlist[userId] || [];
  }

  async syncWishlist(userId: string, productIds: string[]) {
    fileDb.wishlist[userId] = productIds;
    persistFile();
    return productIds;
  }

  async getOrders(userId: string) {
    const userOrders = fileDb.orders.filter(
      (o) => (o.userId || o.customerName) === userId || o.email === (fileDb.users.find((u: any) => u.id === userId)?.email || '')
    );
    return userOrders.length ? userOrders : fileDb.orders.filter((o) => o.email === (fileDb.users.find((u: any) => u.id === userId)?.email || ''));
  }

  async getAllOrders() {
    return [...fileDb.orders];
  }

  async getOrder(orderId: string, userId?: string) {
    const user = userId ? await this.getUserById(userId) : null;
    const email = user?.email;
    return fileDb.orders.find(
      (o) => (o.id === orderId || o.orderNumber === orderId || o.shiprocketAwb === orderId)
        && (email ? o.email === email || o.userId === userId : true)
    ) || null;
  }

  async createOrder(order: Omit<Order, 'id' | 'orderNumber' | 'createdAt'> & { paymentMethod?: string }) {
    const numRand = Math.floor(100000 + Math.random() * 900000);
    const id = `WLT-${numRand}`;
    const orderNumber = `WLT-${numRand}`;
    const now = new Date().toISOString();
    const paymentMethod: Order['paymentMethod'] = order.paymentMethod || 'razorpay';
    const orderStatus: Order['orderStatus'] = paymentMethod === 'cod' ? 'Processing' : 'Printing & Packed';
    const newOrder: Order = {
      id, orderNumber, userId: order.userId, customerName: order.customerName, email: order.email,
      phone: order.phone, address: order.address, items: order.items, subtotal: order.subtotal,
      discount: order.discount, shippingCharge: order.shippingCharge, total: order.total,
      paymentMethod, paymentId: 'pay_wlt_' + Math.random().toString(36).substring(2, 10),
      orderStatus, shiprocketAwb: 'SRWLT' + Math.floor(10000000 + Math.random() * 90000000), createdAt: now,
    };
    fileDb.orders.push(newOrder);
    persistFile();
    return newOrder;
  }

  async trackOrder(orderId: string) {
    const cleanId = orderId.trim().toUpperCase();
    const found = fileDb.orders.find(
      (o) => o.id.toUpperCase() === cleanId || o.orderNumber.toUpperCase() === cleanId || (o.shiprocketAwb && o.shiprocketAwb.toUpperCase() === cleanId)
    );
    return found ?? null;
  }

  async updateOrderStatus(orderId: string, status: Order['orderStatus']) {
    const order = fileDb.orders.find((o) => o.id === orderId || o.orderNumber === orderId);
    if (!order) return null;
    order.orderStatus = status;
    persistFile();
    return order;
  }

  async validateCoupon(code: string, subtotal: number) {
    const coupon = fileDb.coupons.find((c: any) => c.code.toUpperCase() === code.toUpperCase());
    if (!coupon) return { success: false, error: 'Invalid coupon code' };
    const c: Coupon = { code: coupon.code, discountPercent: coupon.discountPercent, minOrderAmount: coupon.minOrderAmount, description: coupon.description };
    if (subtotal < c.minOrderAmount) {
      return { success: false, error: `Minimum order ₹${c.minOrderAmount} required for ${code}` };
    }
    return { success: true, coupon: c, discountAmount: Math.round((subtotal * c.discountPercent) / 100) };
  }

  async getReviews(productId: string) {
    return fileDb.reviews.filter((r: any) => r.productId === productId || !r.productId);
  }

  async createReview(review: { productId: string; customerName: string; rating: number; comment: string; animeTitle?: string }) {
    const newReview: Review = {
      id: 'rev_' + Math.random().toString(36).substring(2, 10), productId: review.productId,
      customerName: review.customerName, rating: review.rating, comment: review.comment,
      date: 'just now', verified: true, animeTitle: review.animeTitle,
    };
    fileDb.reviews.push(newReview);
    persistFile();
    return newReview;
  }

  async subscribeNewsletter(email: string) {
    if (!email || !email.includes('@')) return { success: false, message: 'Enter a valid email address' };
    if (!fileDb.newsletter.includes(email)) {
      fileDb.newsletter.push(email);
      persistFile();
    }
    return { success: true, message: 'Subscribed! Use code WALTIER10 for 10% OFF.' };
  }

  async getFreeShippingThreshold() {
    return fileDb.settings?.freeShippingThreshold ?? 599;
  }

  async getAllProducts() {
    return fileDb.products;
  }

  async getAllUsers() {
    return fileDb.users;
  }

  async updateSettings(key: string, value: unknown) {
    fileDb.settings = { ...fileDb.settings, [key]: value };
    persistFile();
  }

  async getAllCoupons() {
    return fileDb.coupons.map((c: any) => ({
      code: c.code,
      discountPercent: c.discountPercent,
      minOrderAmount: c.minOrderAmount,
      description: c.description,
    }));
  }

  async createProduct(product: Omit<Product, 'id'>) {
    const id = 'wlt_' + Math.random().toString(36).substring(2, 10);
    const newProduct: Product = { ...product, id };
    fileDb.products.push(newProduct);
    persistFile();
    return newProduct;
  }

  async updateProduct(id: string, updates: Partial<Product>) {
    const idx = fileDb.products.findIndex((p: any) => p.id === id);
    if (idx === -1) return null;
    fileDb.products[idx] = { ...fileDb.products[idx], ...updates };
    persistFile();
    return fileDb.products[idx];
  }

  async deleteProduct(id: string) {
    const before = fileDb.products.length;
    fileDb.products = fileDb.products.filter((p: any) => p.id !== id);
    if (fileDb.products.length < before) {
      persistFile();
      return true;
    }
    return false;
  }

  async createCoupon(coupon: Coupon) {
    const existing = fileDb.coupons.findIndex((c: any) => c.code.toUpperCase() === coupon.code.toUpperCase());
    if (existing > -1) {
      fileDb.coupons[existing] = coupon;
    } else {
      fileDb.coupons.push(coupon);
    }
    persistFile();
    return coupon;
  }

  async updateCoupon(code: string, updates: Partial<Coupon>) {
    const idx = fileDb.coupons.findIndex((c: any) => c.code.toUpperCase() === code.toUpperCase());
    if (idx === -1) return null;
    fileDb.coupons[idx] = { ...fileDb.coupons[idx], ...updates };
    persistFile();
    return fileDb.coupons[idx];
  }

  async deleteCoupon(code: string) {
    const before = fileDb.coupons.length;
    fileDb.coupons = fileDb.coupons.filter((c: any) => c.code.toUpperCase() !== code.toUpperCase());
    if (fileDb.coupons.length < before) {
      persistFile();
      return true;
    }
    return false;
  }

  async getAllNewsletter() {
    return [...fileDb.newsletter];
  }

  async getAllReviews() {
    return [...fileDb.reviews];
  }

  async deleteReview(id: string) {
    const before = fileDb.reviews.length;
    fileDb.reviews = fileDb.reviews.filter((r: any) => r.id !== id);
    if (fileDb.reviews.length < before) {
      persistFile();
      return true;
    }
    return false;
  }

  async updateUserRole(id: string, role: 'admin' | 'customer') {
    const user = fileDb.users.find((u: any) => u.id === id);
    if (!user) return null;
    user.role = role;
    persistFile();
    return user;
  }

  async decrementStock(productId: string, quantity: number) {
    const product = fileDb.products.find((p: any) => p.id === productId);
    if (!product) return false;
    const current = Number(product.stockQuantity || 0);
    if (current < quantity) return false;  // never oversell / never go negative
    product.stockQuantity = current - quantity;
    product.inStock = product.stockQuantity > 0;
    persistFile();
    return true;
  }

  async incrementStock(productId: string, quantity: number) {
    const product = fileDb.products.find((p: any) => p.id === productId);
    if (!product) return false;
    product.stockQuantity = Number(product.stockQuantity || 0) + quantity;
    product.inStock = true;
    persistFile();
    return true;
  }

  async createEmailVerificationToken(userId: string, token: string, expiresAt: Date) {
    if (!fileDb.emailVerificationTokens) fileDb.emailVerificationTokens = [];
    fileDb.emailVerificationTokens.push({ userId, token, expiresAt: expiresAt.toISOString() });
    persistFile();
  }

  async consumeEmailVerificationToken(token: string) {
    const idx = fileDb.emailVerificationTokens?.findIndex((t: any) => t.token === token && new Date(t.expiresAt) > new Date()) ?? -1;
    if (idx === -1) return null;
    const userId = fileDb.emailVerificationTokens[idx].userId;
    fileDb.emailVerificationTokens.splice(idx, 1);
    persistFile();
    return userId;
  }

  async createPasswordResetToken(userId: string, token: string, expiresAt: Date) {
    if (!fileDb.passwordResetTokens) fileDb.passwordResetTokens = [];
    fileDb.passwordResetTokens.push({ userId, token, expiresAt: expiresAt.toISOString() });
    persistFile();
  }

  async consumePasswordResetToken(token: string) {
    const idx = fileDb.passwordResetTokens?.findIndex((t: any) => t.token === token && new Date(t.expiresAt) > new Date()) ?? -1;
    if (idx === -1) return null;
    const userId = fileDb.passwordResetTokens[idx].userId;
    fileDb.passwordResetTokens.splice(idx, 1);
    persistFile();
    return userId;
  }

  async updateUserGstNumber(userId: string, gstNumber: string) {
    const user = fileDb.users.find((u: any) => u.id === userId);
    if (!user) return null;
    user.gst_number = gstNumber;
    persistFile();
    return user;
  }

  async updateUserPassword(userId: string, hashedPassword: string) {
    const user = fileDb.users.find((u: any) => u.id === userId);
    if (!user) return null;
    user.password = hashedPassword;
    persistFile();
    return user;
  }

  async markEmailVerified(userId: string) {
    const user = fileDb.users.find((u: any) => u.id === userId);
    if (!user) return null;
    user.email_verified = true;
    persistFile();
    return user;
  }

  /* ====================== Address book (FileStorage) ====================== */

  async addUserAddress(userId: string, address: {
    id: string;
    street: string;
    city: string;
    state: string;
    pincode: string;
    country: string;
    isDefault: boolean;
  }): Promise<DbUser | null> {
    const user = fileDb.users.find((u: any) => u.id === userId);
    if (!user) return null;
    user.addresses = user.addresses || [];
    if (address.isDefault) {
      user.addresses.forEach((a: any) => { a.isDefault = false; });
    }
    user.addresses.push(address);
    persistFile();
    return user;
  }

  async updateUserAddress(userId: string, addressId: string, updates: Partial<{
    street: string;
    city: string;
    state: string;
    pincode: string;
    country: string;
    isDefault: boolean;
  }>): Promise<DbUser | null> {
    const user = fileDb.users.find((u: any) => u.id === userId);
    if (!user) return null;
    user.addresses = user.addresses || [];
    const idx = user.addresses.findIndex((a: any) => a.id === addressId);
    if (idx === -1) return null;
    if (updates.isDefault) {
      user.addresses.forEach((a: any) => { a.isDefault = false; });
    }
    user.addresses[idx] = { ...user.addresses[idx], ...updates };
    persistFile();
    return user;
  }

  async deleteUserAddress(userId: string, addressId: string): Promise<boolean> {
    const user = fileDb.users.find((u: any) => u.id === userId);
    if (!user) return false;
    user.addresses = user.addresses || [];
    const before = user.addresses.length;
    user.addresses = user.addresses.filter((a: any) => a.id !== addressId);
    if (user.addresses.length === before) return false;
    persistFile();
    return true;
  }

  async setDefaultUserAddress(userId: string, addressId: string): Promise<DbUser | null> {
    const user = fileDb.users.find((u: any) => u.id === userId);
    if (!user) return null;
    user.addresses = user.addresses || [];
    const target = user.addresses.find((a: any) => a.id === addressId);
    if (!target) return null;
    user.addresses.forEach((a: any) => { a.isDefault = a.id === addressId; });
    persistFile();
    return user;
  }

  async seed() {
    // File storage has its own seed.ts; this is a no-op here.
    return;
  }
}

/* ========================================================================
   Factory
   ======================================================================== */

export function createStorage(): Storage {
  if (DATABASE_URL) {
    return new PgStorage();
  }
  return new FileStorage();
}

export { DB_PATH };
