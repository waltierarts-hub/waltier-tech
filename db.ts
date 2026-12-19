import { Pool } from 'pg';
import bcrypt from 'bcryptjs';
import { randomUUID } from 'crypto';
import { SAMPLE_PRODUCTS, SAMPLE_REVIEWS, SAMPLE_COUPONS } from './src/data/mockData';

const DATABASE_URL = process.env.DATABASE_URL;

const uuid = () => randomUUID();

// Pool is only created when DATABASE_URL is configured; pg connects lazily on first query.
export const pool = DATABASE_URL ? new Pool({
  connectionString: DATABASE_URL,
  ...(process.env.NODE_ENV === 'production'
    ? { ssl: { rejectUnauthorized: false } }
    : {}),
}) : null;

type Json = Record<string, unknown> | null;

function toJson(value: unknown): Json {
  if (value === null || value === undefined) return null;
  if (typeof value === 'object') return value as Json;
  try {
    return JSON.parse(String(value));
  } catch {
    return null;
  }
}

async function requirePool() {
  if (!pool) {
    throw new Error('DATABASE_URL is not configured; PostgreSQL is unavailable in this mode.');
  }
  return pool;
}

/* ========================================================================
   Schema initialization & seeding (PostgreSQL only)
   Aligned with the Supabase schema: id columns are uuid, app generates UUIDs.
   ======================================================================== */

const TABLES = [
  `CREATE TABLE IF NOT EXISTS users (
    id uuid PRIMARY KEY,
    full_name TEXT NOT NULL,
    email TEXT UNIQUE NOT NULL,
    password_hash TEXT NOT NULL,
    phone TEXT,
    role TEXT NOT NULL DEFAULT 'customer',
    email_verified BOOLEAN NOT NULL DEFAULT FALSE,
    addresses JSONB NOT NULL DEFAULT '[]',
    gst_number TEXT,
    created_at TIMESTAMP NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMP NOT NULL DEFAULT NOW()
  )`,
  `CREATE TABLE IF NOT EXISTS email_verification_tokens (
    id SERIAL PRIMARY KEY,
    user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    token TEXT NOT NULL,
    expires_at TIMESTAMP NOT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT NOW()
  )`,
  `CREATE TABLE IF NOT EXISTS password_reset_tokens (
    id SERIAL PRIMARY KEY,
    user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    token TEXT NOT NULL,
    expires_at TIMESTAMP NOT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT NOW()
  )`,
  `CREATE TABLE IF NOT EXISTS newsletter (
    id uuid PRIMARY KEY,
    email TEXT UNIQUE NOT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT NOW()
  )`,
  `CREATE TABLE IF NOT EXISTS products (
    id uuid PRIMARY KEY,
    name TEXT NOT NULL,
    category TEXT NOT NULL,
    anime TEXT NOT NULL,
    price NUMERIC NOT NULL,
    original_price NUMERIC NOT NULL,
    rating NUMERIC NOT NULL DEFAULT 0,
    reviews_count INTEGER NOT NULL DEFAULT 0,
    images JSONB NOT NULL DEFAULT '[]',
    description TEXT,
    features JSONB NOT NULL DEFAULT '[]',
    in_stock BOOLEAN NOT NULL DEFAULT TRUE,
    stock_quantity INTEGER NOT NULL DEFAULT 0,
    is_bestseller BOOLEAN NOT NULL DEFAULT FALSE,
    is_featured BOOLEAN NOT NULL DEFAULT FALSE,
    tags JSONB NOT NULL DEFAULT '[]',
    sizes JSONB NOT NULL DEFAULT '[]',
    finishes JSONB NOT NULL DEFAULT '[]',
    frames JSONB,
    created_at TIMESTAMP NOT NULL DEFAULT NOW()
  )`,
  `CREATE TABLE IF NOT EXISTS cart_items (
    id uuid PRIMARY KEY,
    user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    cart_item_id TEXT NOT NULL,
    product_id TEXT NOT NULL,
    name TEXT NOT NULL,
    image TEXT NOT NULL,
    price NUMERIC NOT NULL,
    size TEXT NOT NULL,
    finish TEXT NOT NULL,
    frame TEXT,
    quantity INTEGER NOT NULL DEFAULT 1,
    is_custom BOOLEAN NOT NULL DEFAULT FALSE,
    custom_image_url TEXT,
    UNIQUE (user_id, cart_item_id),
    created_at TIMESTAMP NOT NULL DEFAULT NOW()
  )`,
  `CREATE TABLE IF NOT EXISTS wishlist (
    id uuid PRIMARY KEY,
    user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    product_id TEXT NOT NULL,
    added_at TIMESTAMP NOT NULL DEFAULT NOW(),
    UNIQUE (user_id, product_id)
  )`,
  `CREATE TABLE IF NOT EXISTS orders (
    id uuid PRIMARY KEY,
    order_number TEXT,
    user_id uuid REFERENCES users(id) ON DELETE SET NULL,
    customer_name TEXT NOT NULL,
    email TEXT NOT NULL,
    phone TEXT,
    address JSONB NOT NULL DEFAULT '{}',
    items JSONB NOT NULL DEFAULT '[]',
    subtotal NUMERIC NOT NULL DEFAULT 0,
    discount NUMERIC NOT NULL DEFAULT 0,
    shipping_charge NUMERIC NOT NULL DEFAULT 0,
    total NUMERIC NOT NULL DEFAULT 0,
    payment_method TEXT NOT NULL DEFAULT 'razorpay',
    payment_id TEXT,
    order_status TEXT NOT NULL DEFAULT 'Processing',
    shiprocket_awb TEXT,
    created_at TIMESTAMP NOT NULL DEFAULT NOW()
  )`,
  `CREATE TABLE IF NOT EXISTS coupons (
    code TEXT PRIMARY KEY,
    discount_percent INTEGER NOT NULL DEFAULT 0,
    min_order_amount NUMERIC NOT NULL DEFAULT 0,
    description TEXT
  )`,
  `CREATE TABLE IF NOT EXISTS reviews (
    id uuid PRIMARY KEY,
    product_id uuid NOT NULL REFERENCES products(id) ON DELETE CASCADE,
    customer_name TEXT NOT NULL,
    rating NUMERIC NOT NULL DEFAULT 0,
    comment TEXT NOT NULL,
    date TEXT,
    verified BOOLEAN NOT NULL DEFAULT TRUE,
    anime_title TEXT,
    created_at TIMESTAMP NOT NULL DEFAULT NOW()
  )`,
  `CREATE TABLE IF NOT EXISTS settings (
    id uuid PRIMARY KEY,
    key TEXT UNIQUE NOT NULL,
    value TEXT NOT NULL
  )`,
];

const ALTER_COLUMNS = [
  `ALTER TABLE users ADD COLUMN IF NOT EXISTS full_name TEXT`,
  `ALTER TABLE users ADD COLUMN IF NOT EXISTS password_hash TEXT`,
  `ALTER TABLE users ADD COLUMN IF NOT EXISTS addresses JSONB NOT NULL DEFAULT '[]'`,
  `ALTER TABLE users ADD COLUMN IF NOT EXISTS gst_number TEXT`,
  `ALTER TABLE products ADD COLUMN IF NOT EXISTS stock_quantity INTEGER NOT NULL DEFAULT 0`,
];

// Backfill new columns from old ones so pre-existing rows keep working.
const BACKFILL_COLUMNS = [
  `UPDATE users SET full_name = COALESCE(full_name, name) WHERE full_name IS NULL`,
  `UPDATE users SET password_hash = COALESCE(password_hash, password) WHERE password_hash IS NULL`,
];

async function initTables() {
  const p = await requirePool();
  for (const sql of TABLES) {
    try { await p.query(sql); } catch {}
  }
  for (const sql of ALTER_COLUMNS) {
    try { await p.query(sql); } catch {}
  }
  for (const sql of BACKFILL_COLUMNS) {
    try { await p.query(sql); } catch {}
  }
}

async function seedIfEmpty() {
  const p = await requirePool();

  const { rows: existingUsers } = await p.query('SELECT id FROM users LIMIT 1');
  if (existingUsers.length === 0) {
    const now = new Date().toISOString();
    const adminId = uuid();
    const customerId = uuid();
    const adminPw = await bcrypt.hash('admin123', 10);
    const customerPw = await bcrypt.hash('customer123', 10);
    await p.query(
      `INSERT INTO users (id, full_name, email, password_hash, role, phone, addresses, created_at)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8), ($9,$10,$11,$12,$13,$14,$15,$16)`,
      [
        adminId, 'WALTIER Studio Admin', 'admin@waltier.in', adminPw, 'admin',
        '+91 98765 43210', JSON.stringify([{ id: 'addr_1', street: '42, Indiranagar 100 Feet Road', city: 'Bengaluru', state: 'Karnataka', pincode: '560038', country: 'India', isDefault: true }]), now,
        customerId, 'Aarav Kulkarni', 'aarav@example.com', customerPw, 'customer',
        '+91 98765 43210', JSON.stringify([{ id: 'addr_1', street: '42, Indiranagar 100 Feet Road', city: 'Bengaluru', state: 'Karnataka', pincode: '560038', country: 'India', isDefault: true }]), now,
      ]
    );
  }

  const { rows: existingCoupons } = await p.query('SELECT code FROM coupons LIMIT 1');
  if (existingCoupons.length === 0) {
    for (const c of SAMPLE_COUPONS) {
      await p.query(
        `INSERT INTO coupons (code, discount_percent, min_order_amount, description) VALUES ($1,$2,$3,$4)`,
        [c.code, c.discountPercent, c.minOrderAmount, c.description]
      );
    }
  }

  const { rows: existingProducts } = await p.query('SELECT id FROM products LIMIT 1');
  let firstProductId: string | null = null;
  if (existingProducts.length === 0) {
    for (const product of SAMPLE_PRODUCTS) {
      const productId = uuid();
      if (!firstProductId) firstProductId = productId;
      await p.query(
        `INSERT INTO products
         (id, name, category, anime, price, original_price, rating, reviews_count, images, description, features, in_stock, is_bestseller, is_featured, tags, sizes, finishes, frames, created_at)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18,$19)`,
        [
          productId, product.name, product.category, product.anime, product.price, product.originalPrice,
          product.rating, product.reviewsCount, JSON.stringify(product.images), product.description,
          JSON.stringify(product.features), product.inStock, !!product.isBestseller, !!product.isFeatured,
          JSON.stringify(product.tags), JSON.stringify(product.sizes),
          JSON.stringify(product.finishes), product.frames ? JSON.stringify(product.frames) : null,
          new Date().toISOString(),
        ]
      );
    }
  } else {
    const { rows } = await p.query('SELECT id FROM products LIMIT 1');
    firstProductId = rows[0]?.id ?? null;
  }

  const { rows: existingReviews } = await p.query('SELECT id FROM reviews LIMIT 1');
  if (existingReviews.length === 0 && firstProductId) {
    for (const r of SAMPLE_REVIEWS) {
      await p.query(
        `INSERT INTO reviews (id, product_id, customer_name, rating, comment, date, verified, anime_title, created_at)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9)`,
        [uuid(), firstProductId, r.customerName, r.rating, r.comment, r.date, r.verified, r.animeTitle || '', new Date().toISOString()]
      );
    }
  }

  const { rows: existingSettings } = await p.query("SELECT key FROM settings WHERE key='free_shipping_threshold' LIMIT 1");
  if (existingSettings.length === 0) {
    await p.query("INSERT INTO settings (id, key, value) VALUES ($1,$2,$3)", [uuid(), 'free_shipping_threshold', '599']);
  }
}

/**
 * Initialize PostgreSQL tables and seed data. Only runs when DATABASE_URL is set.
 * Returns false (no-op) when running in file/db.json mode.
 */
export async function initDb(): Promise<boolean> {
  if (!pool) {
    return false;
  }
  await initTables();
  await seedIfEmpty();
  console.log('[db] PostgreSQL tables initialized & seeded');
  return true;
}

export default pool;
