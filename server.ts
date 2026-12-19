import express from 'express';
import { createServer as createViteServer } from 'vite';
import path from 'path';
import dotenv from 'dotenv';
import cors from 'cors';
import jwt from 'jsonwebtoken';
import bcrypt from 'bcryptjs';
import crypto from 'crypto';
import { rateLimit } from 'express-rate-limit';
import { body, validationResult } from 'express-validator';
import multer from 'multer';
import PDFDocument from 'pdfkit';
import Razorpay from 'razorpay';
import { createStorage, type Storage, type Order, type DbUser, type Coupon } from './storage';
import { initDb } from './db';
import { sendOrderConfirmation, sendWelcomeEmail, sendEmailVerificationEmail, sendPasswordResetEmail } from './emailService';
import { createShiprocketOrder, generateMockAWB } from './shiprocketService';

dotenv.config();

/* ========================================================================
   App & Config
   ======================================================================== */
const app = express();
const PORT = Number(process.env.PORT || 3001);
const JWT_SECRET = process.env.JWT_SECRET || 'waltier_dev_secret_change_in_production';
const JWT_EXPIRES_IN = '7d';
const FRONTEND_URL = process.env.FRONTEND_URL || 'http://localhost:3001';
const SHIPROCKET_ENABLED = Boolean(process.env.SHIPROCKET_EMAIL && process.env.SHIPROCKET_PASSWORD);
const RAZORPAY_ENABLED = Boolean(process.env.RAZORPAY_KEY_ID && process.env.RAZORPAY_KEY_SECRET);
const APP_BASE_URL = process.env.APP_BASE_URL || 'http://localhost:3001';

const razorpay = RAZORPAY_ENABLED
  ? new Razorpay({
      key_id: process.env.RAZORPAY_KEY_ID!,
      key_secret: process.env.RAZORPAY_KEY_SECRET!,
    })
  : null;

const storage: Storage = createStorage();

/* ========================================================================
   Global error safety — async route rejections must return 500, not crash
   Express 4 does not catch rejections from async handlers, so we guard both
   unhandled promise rejections and add a final error middleware.
   ======================================================================== */

process.on('unhandledRejection', (reason: any) => {
  console.error('[unhandledRejection]', reason?.stack || reason);
});

process.on('uncaughtException', (err: any) => {
  console.error('[uncaughtException]', err?.stack || err);
});

app.use(express.json({ limit: '20mb', verify: (_req, _res, buf) => { (_req as any).rawBody = buf; } }));
app.use(cors({
  origin: [FRONTEND_URL, 'http://localhost:3001', 'http://localhost:5173'],
  credentials: true,
}));
app.use('/uploads', express.static(path.resolve(import.meta.dirname, 'public', 'uploads')));

/* ========================================================================
   Validation Helper
   ======================================================================== */

function handleValidationErrors(req: any, res: any, next: any) {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ success: false, error: errors.array()[0].msg });
  }
  next();
}

/* ========================================================================
   File Upload (multer)
   ======================================================================== */

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024 }, // 10 MB
  fileFilter: (_req, file, cb) => {
    const allowed = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];
    if (!allowed.includes(file.mimetype)) {
      return cb(new Error('Only JPEG, PNG, WebP, GIF images are allowed'));
    }
    cb(null, true);
  },
});

/* ========================================================================
   Rate Limiting
   ======================================================================== */

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 10, // 10 attempts per window per IP
  message: { success: false, error: 'Too many attempts, please try again later' },
  standardHeaders: true,
  legacyHeaders: false,
});

const generalLimiter = rateLimit({
  windowMs: 60 * 1000, // 1 minute
  max: 150, // 150 requests per minute per IP
  message: { success: false, error: 'Too many requests, please slow down' },
  standardHeaders: true,
  legacyHeaders: false,
});

app.use('/api/auth/login', authLimiter);
app.use('/api/auth/register', authLimiter);
app.use('/api/', generalLimiter);

const writeLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 30,
  message: { success: false, error: 'Too many requests, please slow down' },
  standardHeaders: true,
  legacyHeaders: false,
});

app.use('/api/coupons/validate', writeLimiter);
app.use('/api/newsletter', writeLimiter);
app.use('/api/razorpay/create-order', writeLimiter);
app.use('/api/shipping/check-pincode', writeLimiter);

/* ========================================================================
   Initialize DB (PostgreSQL tables + seed, or no-op for file mode)
   ======================================================================== */
storage.seed().catch((err: any) => {
  console.error('[db] seed failed:', err.message);
});

/* ========================================================================
   Auth helpers
   ======================================================================== */
function signToken(user: { id: string; email: string; role: string }) {
  return jwt.sign({ userId: user.id, email: user.email, role: user.role }, JWT_SECRET, { expiresIn: JWT_EXPIRES_IN });
}

function sanitizeUser(user: DbUser) {
  const { password, ...rest } = user;
  return rest;
}

async function authMiddleware(req: any, res: any, next: any) {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) {
    return res.status(401).json({ success: false, error: 'Authentication required' });
  }
  const token = header.slice(7);
  try {
    const decoded = jwt.verify(token, JWT_SECRET) as { userId: string; email: string; role: string };
    const user = await storage.getUserById(decoded.userId);
    if (!user) {
      return res.status(401).json({ success: false, error: 'User not found' });
    }
    req.user = {
      id: user.id, name: user.name, email: user.email, role: user.role,
      phone: user.phone, addresses: user.addresses, gstNumber: user.gstNumber, emailVerified: user.emailVerified,
    };
    next();
  } catch {
    return res.status(401).json({ success: false, error: 'Invalid or expired token' });
  }
}

function adminMiddleware(req: any, res: any, next: any) {
  if (req.user?.role !== 'admin') {
    return res.status(403).json({ success: false, error: 'Admin access required' });
  }
  next();
}

/* ========================================================================
   Health
   ======================================================================== */
app.get('/api/health', async (_req: any, res: any) => {
  try {
    const health = await storage.health();
    res.json({ ...health, status: 'ok', brand: 'WALTIER Poster Company API' });
  } catch {
    res.json({ status: 'ok', brand: 'WALTIER Poster Company API', products: 0 });
  }
});

/* ========================================================================
   Auth
   ======================================================================== */
app.post('/api/auth/register', [
  body('name').trim().notEmpty().withMessage('Name is required'),
  body('email').isEmail().normalizeEmail().withMessage('Valid email is required'),
  body('password').isLength({ min: 6 }).withMessage('Password must be at least 6 characters'),
], handleValidationErrors, async (req: any, res: any) => {
  try {
    const { name, email, password } = req.body;
    const existing = await storage.getUserByEmail(email);
    if (existing) {
      return res.status(409).json({ success: false, error: 'Email already registered' });
    }
    const user = await storage.createUser({ name, email, password, role: 'customer', phone: '', addresses: [] });
    // Send welcome email (non-blocking)
    sendWelcomeEmail({ to: email, name }).catch(() => {});
    // Create email verification token + send verification email (non-blocking)
    ;(async () => {
      try {
        const token = crypto.randomBytes(32).toString('hex');
        const expiresAt = new Date(Date.now() + 15 * 60 * 1000);
        await storage.createEmailVerificationToken(user.id, token, expiresAt);
        const verifyUrl = `${APP_BASE_URL}/api/auth/verify-email/${token}`;
        await sendEmailVerificationEmail({ to: email, name, verifyUrl }).catch(() => {});
      } catch {
        // ignore email failures — account still created
      }
    })();
    res.json({
      success: true,
      token: signToken(user),
      user: { ...sanitizeUser(user), emailVerified: false },
    });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

app.post('/api/auth/login', [
  body('email').isEmail().normalizeEmail().withMessage('Valid email is required'),
  body('password').notEmpty().withMessage('Password is required'),
], handleValidationErrors, async (req: any, res: any) => {
  try {
    const { email, password } = req.body;
    const user = await storage.getUserByEmail(email);
    if (!user) {
      return res.status(401).json({ success: false, error: 'Invalid email or password' });
    }
    const valid = await bcrypt.compare(password, user.password);
    if (!valid) {
      return res.status(401).json({ success: false, error: 'Invalid email or password' });
    }
    res.json({
      success: true,
      token: signToken(user),
      user: sanitizeUser(user),
    });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

app.get('/api/auth/me', authMiddleware, (req: any, res: any) => {
  res.json({ success: true, user: req.user });
});

/* ========================================================================
   Address book (customer)
   ======================================================================== */

app.get('/api/auth/addresses', authMiddleware, async (req: any, res: any) => {
  try {
    const user = await storage.getUserById(req.user.id);
    if (!user) {
      return res.status(404).json({ success: false, error: 'User not found' });
    }
    res.json({ success: true, addresses: user.addresses || [] });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

app.post('/api/auth/addresses', authMiddleware, async (req: any, res: any) => {
  try {
    const { street, city, state, pincode, country, isDefault } = req.body;
    if (!street || !city || !state || !pincode) {
      return res.status(400).json({ success: false, error: 'street, city, state and pincode are required' });
    }
    const address = {
      id: `addr_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
      street, city, state, pincode, country: country || 'India',
      isDefault: isDefault === true,
    };
    const user = await storage.addUserAddress(req.user.id, address);
    if (!user) {
      return res.status(404).json({ success: false, error: 'User not found' });
    }
    res.json({ success: true, addresses: user.addresses || [], address });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

app.put('/api/auth/addresses/:addressId', authMiddleware, async (req: any, res: any) => {
  try {
    const { addressId } = req.params;
    const updates = req.body;
    const user = await storage.updateUserAddress(req.user.id, addressId, updates);
    if (!user) {
      return res.status(404).json({ success: false, error: 'Address not found' });
    }
    res.json({ success: true, addresses: user.addresses || [] });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

app.delete('/api/auth/addresses/:addressId', authMiddleware, async (req: any, res: any) => {
  try {
    const { addressId } = req.params;
    const ok = await storage.deleteUserAddress(req.user.id, addressId);
    if (!ok) {
      return res.status(404).json({ success: false, error: 'Address not found' });
    }
    const user = await storage.getUserById(req.user.id);
    res.json({ success: true, addresses: user?.addresses || [] });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

app.patch('/api/auth/addresses/:addressId/default', authMiddleware, async (req: any, res: any) => {
  try {
    const { addressId } = req.params;
    const user = await storage.setDefaultUserAddress(req.user.id, addressId);
    if (!user) {
      return res.status(404).json({ success: false, error: 'Address not found' });
    }
    res.json({ success: true, addresses: user.addresses || [] });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

/* ========================================================================
   Password Reset / Forgot Password
   ======================================================================== */

const resetLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 5,
  message: { success: false, error: 'Too many reset attempts, please try again later' },
  standardHeaders: true,
  legacyHeaders: false,
});

app.post('/api/auth/forgot-password', resetLimiter, [
  body('email').isEmail().normalizeEmail().withMessage('Valid email is required'),
], handleValidationErrors, async (req: any, res: any) => {
  // Always return success to prevent email enumeration
  const { email } = req.body;
  const user = await storage.getUserByEmail(email);
  if (user) {
    try {
      const token = crypto.randomBytes(32).toString('hex');
      const expiresAt = new Date(Date.now() + 15 * 60 * 1000); // 15 min
      await storage.createPasswordResetToken(user.id, token, expiresAt);
      const resetUrl = `${APP_BASE_URL}/reset-password?token=${token}`;
      await sendPasswordResetEmail({ to: email, name: user.name, resetUrl }).catch(() => {});
    } catch {
      // ignore email failures
    }
  }
  res.json({ success: true, message: 'If an account exists, a reset link has been sent.' });
});

app.post('/api/auth/reset-password', [
  body('token').notEmpty().withMessage('Token is required'),
  body('password').isLength({ min: 6 }).withMessage('Password must be at least 6 characters'),
], handleValidationErrors, async (req: any, res: any) => {
  try {
    const { token, password } = req.body;
    const userId = await storage.consumePasswordResetToken(token);
    if (!userId) {
      return res.status(400).json({ success: false, error: 'Invalid or expired reset token' });
    }
    const hashed = await bcrypt.hash(password, 10);
    const user = await storage.updateUserPassword(userId, hashed);
    if (!user) {
      return res.status(404).json({ success: false, error: 'User not found' });
    }
    res.json({ success: true, message: 'Password reset successful. Please log in.' });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

/* ========================================================================
   Email Verification
   ======================================================================== */

app.post('/api/auth/resend-verification', resetLimiter, [
  body('email').isEmail().normalizeEmail().withMessage('Valid email is required'),
], handleValidationErrors, async (req: any, res: any) => {
  const { email } = req.body;
  const user = await storage.getUserByEmail(email);
  if (user && !user.emailVerified) {
    try {
      const token = crypto.randomBytes(32).toString('hex');
      const expiresAt = new Date(Date.now() + 15 * 60 * 1000);
      await storage.createEmailVerificationToken(user.id, token, expiresAt);
      const verifyUrl = `${APP_BASE_URL}/api/auth/verify-email/${token}`;
      await sendEmailVerificationEmail({ to: email, name: user.name, verifyUrl }).catch(() => {});
    } catch {
      // ignore
    }
  }
  res.json({ success: true, message: 'If an unverified account exists, a verification link has been sent.' });
});

app.get('/api/auth/verify-email/:token', async (req: any, res: any) => {
  try {
    const userId = await storage.consumeEmailVerificationToken(req.params.token);
    if (!userId) {
      return res.status(400).json({ success: false, error: 'Invalid or expired verification token' });
    }
    const user = await storage.markEmailVerified(userId);
    if (!user) {
      return res.status(404).json({ success: false, error: 'User not found' });
    }
    res.json({ success: true, message: 'Email verified successfully. You can now log in.' });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

/* ========================================================================
   Products
   ======================================================================== */
app.get('/api/products', async (_req: any, res: any) => {
  const { category } = _req.query;
  const products = await storage.getProducts(category as string | undefined);
  res.json({ success: true, products, count: products.length });
});

app.get('/api/products/:id', async (req: any, res: any) => {
  const product = await storage.getProduct(req.params.id);
  if (!product) {
    return res.status(404).json({ success: false, error: 'Product not found' });
  }
  res.json({ success: true, product });
});

/* ========================================================================
   Cart
   ======================================================================== */
app.get('/api/cart', authMiddleware, async (req: any, res: any) => {
  const items = await storage.getCart(req.user.id);
  res.json({ success: true, cart: { items } });
});

app.post('/api/cart/sync', authMiddleware, async (req: any, res: any) => {
  const { items } = req.body;
  if (!Array.isArray(items)) {
    return res.status(400).json({ success: false, error: 'items array required' });
  }
  const synced = await storage.syncCart(req.user.id, items);
  res.json({ success: true, cart: { items: synced } });
});

app.post('/api/cart/add', authMiddleware, async (req: any, res: any) => {
  try {
    const item = req.body;
    if (!item || !item.cartItemId || !item.productId) {
      return res.status(400).json({ success: false, error: 'cart item is required' });
    }
    const items = await storage.addToCart(req.user.id, item);
    res.json({ success: true, cart: { items } });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

/* ========================================================================
   Wishlist
   ======================================================================== */
app.get('/api/wishlist', authMiddleware, async (req: any, res: any) => {
  const wishlist = await storage.getWishlist(req.user.id);
  res.json({ success: true, wishlist });
});

app.post('/api/wishlist/sync', authMiddleware, async (req: any, res: any) => {
  const { wishlist } = req.body;
  if (!Array.isArray(wishlist)) {
    return res.status(400).json({ success: false, error: 'wishlist array required' });
  }
  const synced = await storage.syncWishlist(req.user.id, wishlist);
  res.json({ success: true, wishlist: synced });
});

/* ========================================================================
   Orders
   ======================================================================== */
app.get('/api/orders', authMiddleware, async (req: any, res: any) => {
  const orders = await storage.getOrders(req.user.id);
  res.json({ success: true, orders });
});

app.post('/api/orders', authMiddleware, [
  body('orderDetails.customerName').notEmpty().withMessage('Customer name is required'),
  body('orderDetails.email').isEmail().withMessage('Valid email is required'),
  body('orderDetails.items').isArray().withMessage('Items array is required'),
], handleValidationErrors, async (req: any, res: any) => {
  try {
    const { orderDetails, paymentMethod } = req.body;
    const items: any[] = orderDetails.items || [];

    // Validate every product exists before touching stock.
    for (const item of items) {
      if (!item.productId) continue;
      const product = await storage.getProduct(item.productId);
      if (!product) {
        return res.status(400).json({ success: false, error: `Product not found: ${item.name || item.productId}` });
      }
    }

    // Decrement stock first (atomic per item). Track successes for rollback.
    const decremented: { productId: string; quantity: number }[] = [];
    const shortItems: string[] = [];
    for (const item of items) {
      if (!item.productId) continue;
      const ok = await storage.decrementStock(item.productId, Number(item.quantity || 1));
      if (ok) {
        decremented.push({ productId: item.productId, quantity: Number(item.quantity || 1) });
      } else {
        const product = await storage.getProduct(item.productId);
        shortItems.push(product ? `Insufficient stock for "${product.name}"` : `Product not found: ${item.productId}`);
      }
    }
    if (shortItems.length > 0) {
      // Roll back stock for items that already decremented.
      await Promise.all(decremented.map((d) => storage.incrementStock(d.productId, d.quantity)));
      return res.status(400).json({ success: false, error: shortItems.join(', ') });
    }

    const order = await storage.createOrder({
      userId: req.user.id,
      customerName: orderDetails.customerName || req.user.name,
      email: orderDetails.email || req.user.email,
      phone: orderDetails.phone || req.user.phone,
      address: orderDetails.address || { street: '', city: '', state: '', pincode: '', country: 'India' },
      items: orderDetails.items,
      subtotal: orderDetails.subtotal || 0,
      discount: orderDetails.discount || 0,
      shippingCharge: orderDetails.shippingCharge || 0,
      total: orderDetails.total || 0,
      paymentMethod,
      orderStatus: paymentMethod === 'cod' ? 'Processing' : 'Printing & Packed',
    });

    if (!order) {
      // Order creation failed after stock decremented — restore stock.
      await Promise.all(decremented.map((d) => storage.incrementStock(d.productId, d.quantity)));
      return res.status(500).json({ success: false, error: 'Failed to create order' });
    }

    // Shiprocket integration (if configured) + email confirmation (non-blocking)
    if (SHIPROCKET_ENABLED) {
      const awb = order.shiprocketAwb || generateMockAWB();
      try {
        const shiprocketResult = await createShiprocketOrder({
          order_id: order.id,
          customer_name: order.customerName,
          customer_phone: order.phone,
          customer_email: order.email,
          customer_address: order.address.street,
          customer_city: order.address.city,
          customer_state: order.address.state,
          customer_pincode: order.address.pincode,
          customer_country: order.address.country,
          pickup_location: process.env.SHIPROCKET_PICKUP_LOCATION || 'Bengaluru, Karnataka',
          items: order.items.map((item: any) => ({
            name: item.name,
            sku: item.productId,
            units: item.quantity,
            selling_price: item.price,
            discount: 0,
            tax: 0,
            hsn: '',
            weight: 0.5,
          })),
          order_items: JSON.stringify(order.items),
          weight: order.items.reduce((sum: number, i: any) => sum + (i.quantity * 0.5), 0),
          payment_method: paymentMethod || 'COD',
          shipping_charges: order.shippingCharge,
          transaction_charges: 0,
          total_discount: order.discount,
          total_tax: 0,
          total_amount: order.total,
          sub_total: order.subtotal,
        });
        if (shiprocketResult.success && shiprocketResult.awbCode) {
          await storage.updateOrderStatus(order.id, order.orderStatus);
          // Update AWB if Shiprocket returned one
          await storage.getOrder(order.id, req.user.id); // ensure order exists
        }
      } catch (shiprocketError: any) {
        console.error('[shiprocket] Order creation failed:', shiprocketError.message);
      }
    }

    sendOrderConfirmation({
      to: order.email,
      orderId: order.id,
      customerName: order.customerName,
      total: order.total,
      paymentMethod: order.paymentMethod,
      shiprocketAwb: order.shiprocketAwb,
    }).catch(() => {});

    res.json({ success: true, order });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

/* public tracking (no auth) — used by TrackOrderView */
app.get('/api/orders/track/:id', async (req: any, res: any) => {
  const order = await storage.trackOrder(req.params.id);
  if (!order) {
    return res.status(404).json({ success: false, error: 'Order not found' });
  }
  res.json({ success: true, order });
});

app.get('/api/orders/:id', authMiddleware, async (req: any, res: any) => {
  const order = await storage.getOrder(req.params.id, req.user.id);
  if (!order) {
    return res.status(404).json({ success: false, error: 'Order not found' });
  }
  res.json({ success: true, order });
});

/* ========================================================================
   GST Invoice PDF (order owner or admin)
   ======================================================================== */

app.get('/api/orders/:id/invoice', authMiddleware, async (req: any, res: any) => {
  try {
    const order = await storage.getOrder(req.params.id, req.user.id);
    if (!order) {
      return res.status(404).json({ success: false, error: 'Order not found' });
    }
    const isOwner = order.userId === req.user.id;
    const isAdmin = req.user.role === 'admin';
    if (!isOwner && !isAdmin) {
      return res.status(403).json({ success: false, error: 'Not authorized to view this invoice' });
    }

    // GST number from the user profile (fallback to order-stored or empty)
    let gstNumber = '';
    try {
      if (order.userId) {
        const user = await storage.getUserById(order.userId);
        if (user?.gstNumber) gstNumber = user.gstNumber;
      }
    } catch {}

    const doc = new PDFDocument({ size: 'A4', margin: 50 });
    const chunks: Buffer[] = [];
    doc.on('data', (ch: Buffer) => chunks.push(ch));
    doc.on('end', () => {
      const pdf = Buffer.concat(chunks);
      res.set({
        'Content-Type': 'application/pdf',
        'Content-Disposition': `attachment; filename="waltier-invoice-${order.orderNumber}.pdf"`,
        'Content-Length': pdf.length,
      });
      res.send(pdf);
    });

    doc.font('Helvetica-Bold').fontSize(22).fillColor('#050507').text('WALTIER', 50, 45);
    doc.font('Helvetica').fontSize(10).fillColor('#A5A1A5').text('Collectible Archival Prints • Bengaluru, India', 50, 72);
    doc.font('Helvetica-Bold').fontSize(16).fillColor('#FF1838').text('GST Invoice', 50, 100);
    doc.font('Helvetica').fontSize(9).fillColor('#333')
      .text(`Invoice #: ${order.orderNumber}`, 50, 125)
      .text(`Order ID: ${order.id}`, 50, 137)
      .text(`Date: ${new Date(order.createdAt).toLocaleDateString('en-IN')}`, 50, 149)
      .text(`Order Status: ${order.orderStatus}`, 50, 161);

    // Bill to
    doc.font('Helvetica-Bold').fontSize(11).text('Bill To', 50, 185);
    doc.font('Helvetica').fontSize(9)
      .text(order.customerName, 50, 198)
      .text(order.email, 50, 210)
      .text(order.phone || '', 50, 222)
      .text(`${order.address.street}, ${order.address.city}, ${order.address.state} - ${order.address.pincode}`, 50, 234)
      .text(order.address.country, 50, 246);

    // GST
    doc.font('Helvetica-Bold').fontSize(9).text(`GSTIN: ${gstNumber || 'Not provided'}`, 50, 260);

    // Table header
    let y = 285;
    const tableX = 50;
    doc.font('Helvetica-Bold').fontSize(9).fillColor('#050507');
    doc.text('Item', tableX, y);
    doc.text('Size', 300, y);
    doc.text('Qty', 360, y);
    doc.text('Price', 410, y);
    doc.text('Amount', 470, y);
    doc.moveTo(tableX, y + 12).lineTo(560, y + 12).stroke();

    y += 24;
    doc.font('Helvetica').fontSize(9).fillColor('#333');
    for (const item of order.items) {
      const amount = Number(item.price || 0) * Number(item.quantity || 1);
      doc.text(String(item.name || ''), tableX, y, { width: 240, ellipsis: true });
      doc.text(String(item.size || ''), 300, y);
      doc.text(String(item.quantity || 1), 360, y);
      doc.text(`₹${Number(item.price || 0)}`, 410, y);
      doc.text(`₹${amount}`, 470, y);
      y += 20;
    }

    // Totals
    y += 10;
    doc.font('Helvetica-Bold').fontSize(9);
    const labelX = 410;
    doc.text('Subtotal', labelX, y); doc.text(`₹${order.subtotal}`, 470, y); y += 18;
    doc.text('Discount', labelX, y); doc.text(`-₹${order.discount}`, 470, y); y += 18;
    doc.text('Shipping', labelX, y); doc.text(`₹${order.shippingCharge}`, 470, y); y += 18;
    doc.fontSize(11).text('Total', labelX, y); doc.text(`₹${order.total}`, 470, y);

    y += 30;
    doc.font('Helvetica-Oblique').fontSize(8).fillColor('#A5A1A5');
    doc.text('WALTIER Studio — E-Commerce Poster Company', 50, y);
    doc.text('GST Invoice generated electronically. This is a computer-generated invoice.', 50, y + 14);

    doc.end();
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

/* admin: update order status */
app.patch('/api/orders/:id/status', authMiddleware, adminMiddleware, async (req: any, res: any) => {
  const { id } = req.params;
  const { status: bodyStatus, orderStatus } = req.body;
  const status = bodyStatus ?? orderStatus;
  if (!status) {
    return res.status(400).json({ success: false, error: 'orderStatus is required' });
  }
  const validStatuses: Order['orderStatus'][] = [
    'Processing',
    'Printing & Packed',
    'Dispatched',
    'Out for Delivery',
    'Delivered',
    'Cancelled',
  ];
  if (!validStatuses.includes(status)) {
    return res.status(400).json({ success: false, error: 'Invalid order status' });
  }
  const order = await storage.updateOrderStatus(id, status);
  if (!order) {
    return res.status(404).json({ success: false, error: 'Order not found' });
  }
  res.json({ success: true, order });
});

/* customer: cancel own order */
app.post('/api/orders/:id/cancel', authMiddleware, async (req: any, res: any) => {
  try {
    const { id } = req.params;
    const order = await storage.getOrder(id, req.user.id);
    if (!order) {
      return res.status(404).json({ success: false, error: 'Order not found' });
    }
    const cancelable: Order['orderStatus'][] = ['Processing', 'Printing & Packed'];
    if (!cancelable.includes(order.orderStatus)) {
      return res.status(400).json({
        success: false,
        error: `Order cannot be cancelled once it is ${order.orderStatus}`,
      });
    }
    const cancelled = await storage.updateOrderStatus(id, 'Cancelled');
    if (!cancelled) {
      return res.status(404).json({ success: false, error: 'Order not found' });
    }
    // Restore stock for each ordered item
    await Promise.all((order.items || []).map(async (item: any) => {
      if (!item.productId) return;
      try {
        await storage.incrementStock(item.productId, Number(item.quantity || 1));
      } catch {
        // stock restore failure is non-fatal; order stays cancelled
      }
    }));
    res.json({ success: true, order: cancelled });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

/* ========================================================================
   Coupons (public validate + admin CRUD)
   ======================================================================== */
app.post('/api/coupons/validate', [
  body('code').trim().notEmpty().withMessage('Coupon code is required'),
  body('subtotal').optional().isNumeric().withMessage('Subtotal must be a number'),
], handleValidationErrors, async (req: any, res: any) => {
  const { code, subtotal } = req.body;
  const result = await storage.validateCoupon(code, subtotal != null ? subtotal : 0);
  if (!result.success) {
    return res.status(result.error ? 400 : 404).json({ success: false, error: result.error });
  }
  res.json({ success: true, coupon: result.coupon, discountAmount: result.discountAmount });
});

/* Admin: list all coupons */
app.get('/api/admin/coupons', authMiddleware, adminMiddleware, async (_req: any, res: any) => {
  const coupons = await storage.getAllCoupons();
  res.json({ success: true, coupons });
});

/* Admin: create or upsert a coupon */
app.post('/api/admin/coupons', authMiddleware, adminMiddleware, async (req: any, res: any) => {
  try {
    const { code, discountPercent, minOrderAmount, description } = req.body;
    if (!code || discountPercent === undefined) {
      return res.status(400).json({ success: false, error: 'code and discountPercent are required' });
    }
    const coupon = await storage.createCoupon({
      code: String(code).toUpperCase(),
      discountPercent: Number(discountPercent),
      minOrderAmount: Number(minOrderAmount || 0),
      description: description || '',
    });
    res.json({ success: true, coupon });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

/* Admin: update a coupon */
app.put('/api/admin/coupons/:code', authMiddleware, adminMiddleware, async (req: any, res: any) => {
  try {
    const updates: Partial<Coupon> = {};
    if (req.body.discountPercent !== undefined) updates.discountPercent = Number(req.body.discountPercent);
    if (req.body.minOrderAmount !== undefined) updates.minOrderAmount = Number(req.body.minOrderAmount);
    if (req.body.description !== undefined) updates.description = String(req.body.description);
    const coupon = await storage.updateCoupon(req.params.code, updates);
    if (!coupon) {
      return res.status(404).json({ success: false, error: 'Coupon not found' });
    }
    res.json({ success: true, coupon });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

/* Admin: delete a coupon */
app.delete('/api/admin/coupons/:code', authMiddleware, adminMiddleware, async (req: any, res: any) => {
  try {
    const deleted = await storage.deleteCoupon(req.params.code);
    if (!deleted) {
      return res.status(404).json({ success: false, error: 'Coupon not found' });
    }
    res.json({ success: true });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

/* Admin: list all orders */
app.get('/api/admin/orders', authMiddleware, adminMiddleware, async (_req: any, res: any) => {
  const orders = await storage.getAllOrders();
  res.json({ success: true, orders });
});

/* Admin: list all products */
app.get('/api/admin/products', authMiddleware, adminMiddleware, async (_req: any, res: any) => {
  const products = await storage.getAllProducts();
  res.json({ success: true, products });
});

/* Admin: create a product */
app.post('/api/admin/products', authMiddleware, adminMiddleware, async (req: any, res: any) => {
  try {
    const product = await storage.createProduct(req.body);
    res.json({ success: true, product });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

/* Admin: update a product */
app.put('/api/admin/products/:id', authMiddleware, adminMiddleware, async (req: any, res: any) => {
  try {
    const product = await storage.updateProduct(req.params.id, req.body);
    if (!product) {
      return res.status(404).json({ success: false, error: 'Product not found' });
    }
    res.json({ success: true, product });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

/* Admin: delete a product */
app.delete('/api/admin/products/:id', authMiddleware, adminMiddleware, async (req: any, res: any) => {
  try {
    const deleted = await storage.deleteProduct(req.params.id);
    if (!deleted) {
      return res.status(404).json({ success: false, error: 'Product not found' });
    }
    res.json({ success: true });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

/* Admin: list all users */
app.get('/api/admin/users', authMiddleware, adminMiddleware, async (_req: any, res: any) => {
  const users = await storage.getAllUsers();
  res.json({ success: true, users: users.map(({ password, ...rest }) => rest) });
});

/* Admin: update user role */
app.put('/api/admin/users/:id/role', authMiddleware, adminMiddleware, async (req: any, res: any) => {
  try {
    const { role } = req.body;
    if (role !== 'admin' && role !== 'customer') {
      return res.status(400).json({ success: false, error: 'Invalid role' });
    }
    const user = await storage.updateUserRole(req.params.id, role);
    if (!user) {
      return res.status(404).json({ success: false, error: 'User not found' });
    }
    const { password, ...rest } = user;
    res.json({ success: true, user: rest });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

/* Admin: dashboard stats */
app.get('/api/admin/stats', authMiddleware, adminMiddleware, async (_req: any, res: any) => {
  try {
    const orders = await storage.getAllOrders();
    const products = await storage.getAllProducts();
    const users = await storage.getAllUsers();
    const revenue = orders.reduce((sum, o) => sum + (o.total || 0), 0);
    const processing = orders.filter((o) => o.orderStatus === 'Processing').length;
    const dispatched = orders.filter((o) => o.orderStatus === 'Dispatched').length;
    const delivered = orders.filter((o) => o.orderStatus === 'Delivered').length;
    res.json({
      success: true,
      stats: {
        totalRevenue: revenue,
        totalOrders: orders.length,
        totalProducts: products.length,
        totalUsers: users.length,
        adminUsers: users.filter((u) => u.role === 'admin').length,
        customerUsers: users.filter((u) => u.role === 'customer').length,
        processingOrders: processing,
        dispatchedOrders: dispatched,
        deliveredOrders: delivered,
      },
    });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

/* Admin: newsletter subscribers */
app.get('/api/admin/newsletter', authMiddleware, adminMiddleware, async (_req: any, res: any) => {
  try {
    const emails = await storage.getAllNewsletter();
    res.json({ success: true, emails, count: emails.length });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

/* Admin: all reviews (moderation) */
app.get('/api/admin/reviews', authMiddleware, adminMiddleware, async (_req: any, res: any) => {
  try {
    const reviews = await storage.getAllReviews();
    res.json({ success: true, reviews });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

/* Admin: delete a review */
app.delete('/api/admin/reviews/:id', authMiddleware, adminMiddleware, async (req: any, res: any) => {
  try {
    const deleted = await storage.deleteReview(req.params.id);
    if (!deleted) {
      return res.status(404).json({ success: false, error: 'Review not found' });
    }
    res.json({ success: true });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

/* Admin: settings */
app.get('/api/admin/settings', authMiddleware, adminMiddleware, async (_req: any, res: any) => {
  try {
    const threshold = await storage.getFreeShippingThreshold();
    res.json({ success: true, settings: { freeShippingThreshold: threshold } });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

app.put('/api/admin/settings', authMiddleware, adminMiddleware, async (req: any, res: any) => {
  try {
    const { key, value } = req.body;
    if (!key) {
      return res.status(400).json({ success: false, error: 'key is required' });
    }
    await storage.updateSettings(key, value);
    res.json({ success: true });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

/* ========================================================================
   Reviews
   ======================================================================== */
app.get('/api/reviews/:productId', async (req: any, res: any) => {
  const reviews = await storage.getReviews(req.params.productId);
  res.json({ success: true, reviews });
});

app.post('/api/reviews', authMiddleware, async (req: any, res: any) => {
  const { productId, rating, comment, animeTitle } = req.body;
  if (!productId || !rating || !comment) {
    return res.status(400).json({ success: false, error: 'productId, rating and comment are required' });
  }
  const review = await storage.createReview({
    productId,
    customerName: req.user.name,
    rating: Number(rating),
    comment,
    animeTitle,
  });
  res.json({ success: true, review });
});

/* ========================================================================
   Newsletter
   ======================================================================== */
app.post('/api/newsletter', [
  body('email').isEmail().normalizeEmail().withMessage('Valid email is required'),
], handleValidationErrors, async (req: any, res: any) => {
  const { email } = req.body;
  const result = await storage.subscribeNewsletter(email);
  res.json({ success: result.success, message: result.message || 'Subscribed!' });
});

/* ========================================================================
   Razorpay (server-side, existing behaviour preserved)
   ======================================================================== */
app.post('/api/razorpay/create-order', authMiddleware, async (_req: any, res: any) => {
  try {
    const { amount, currency = 'INR', receipt } = _req.body;
    if (!amount || typeof amount !== 'number' || amount <= 0) {
      return res.status(400).json({ success: false, error: 'Invalid order amount' });
    }
    // Razorpay Standard Checkout minimum amount: 100 paise (₹1)
    if (amount < 100) {
      return res.status(400).json({ success: false, error: 'Minimum order amount is ₹1.00 (100 paise)' });
    }

    if (razorpay && RAZORPAY_ENABLED) {
      const rzpOrder = await razorpay.orders.create({
        amount: Math.round(amount * 100), // paise
        currency,
        receipt: receipt || `waltier_rcpt_${Date.now()}`,
      });
      return res.json({
        success: true,
        order: {
          id: rzpOrder.id,
          amount: rzpOrder.amount,
          currency: rzpOrder.currency,
          receipt: rzpOrder.receipt,
        },
        key: process.env.RAZORPAY_KEY_ID,
      });
    }

    // Fallback mock (dev without keys)
    const orderId = 'order_wlt_' + Math.random().toString(36).substring(2, 12);
    res.json({
      success: true,
      order: {
        id: orderId,
        amount: Math.round(amount * 100),
        currency,
        receipt: receipt || 'waltier_rcpt_' + Date.now(),
      },
      key: process.env.RAZORPAY_KEY_ID || 'rzp_test_waltier_configured',
    });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

app.post('/api/razorpay/verify', authMiddleware, async (req: any, res: any) => {
  try {
    const { razorpay_payment_id, razorpay_order_id, razorpay_signature, orderDetails } = req.body;
    if (!orderDetails || !orderDetails.items || !Array.isArray(orderDetails.items)) {
      return res.status(400).json({ success: false, error: 'Invalid order payload' });
    }

    // Real Razorpay signature verification when keys are configured — mandatory.
    if (RAZORPAY_ENABLED) {
      if (!razorpay_order_id || !razorpay_payment_id || !razorpay_signature) {
        return res.status(400).json({ success: false, error: 'Razorpay verification fields required' });
      }
      const expected = crypto
        .createHmac('sha256', process.env.RAZORPAY_KEY_SECRET!)
        .update(`${razorpay_order_id}|${razorpay_payment_id}`)
        .digest('hex');
      if (expected !== razorpay_signature) {
        return res.status(400).json({ success: false, error: 'Razorpay signature verification failed' });
      }
    }

    const paymentMethod = orderDetails.paymentMethod || 'razorpay';
    const id = crypto.randomUUID();
    const orderNumber = `WLT-${Math.floor(100000 + Math.random() * 900000)}`;
    const now = new Date().toISOString();
    const orderStatus = paymentMethod === 'cod' ? 'Processing' : 'Printing & Packed';
    const shiprocketAwb = 'SRWLT' + Math.floor(10000000 + Math.random() * 90000000);

    const newOrder: Order = {
      id,
      orderNumber,
      userId: req.user.id,
      customerName: orderDetails.customerName,
      email: orderDetails.email,
      phone: orderDetails.phone,
      address: orderDetails.address || { street: '', city: '', state: '', pincode: '', country: 'India' },
      items: orderDetails.items,
      subtotal: orderDetails.subtotal || 0,
      discount: orderDetails.discount || 0,
      shippingCharge: orderDetails.shippingCharge || 0,
      total: orderDetails.total || 0,
      paymentMethod,
      paymentId: razorpay_payment_id || 'pay_wlt_' + Math.random().toString(36).substring(2, 10),
      orderStatus,
      shiprocketAwb,
      createdAt: now,
    };
    const created = await storage.createOrder(newOrder);

    // Decrement stock first; roll back and reject on any short item.
    const decremented: { productId: string; quantity: number }[] = [];
    const shortItems: string[] = [];
    for (const item of (orderDetails.items || [])) {
      if (!item.productId) continue;
      const ok = await storage.decrementStock(item.productId, Number(item.quantity || 1));
      if (ok) {
        decremented.push({ productId: item.productId, quantity: Number(item.quantity || 1) });
      } else {
        const product: any = await storage.getProduct(item.productId);
        shortItems.push(product ? `Insufficient stock for "${product.name}"` : `Product not found: ${item.productId}`);
      }
    }
    if (shortItems.length > 0) {
      await Promise.all(decremented.map((d) => storage.incrementStock(d.productId, d.quantity)));
      try {
        await storage.updateOrderStatus(created.id, 'Cancelled');
      } catch {}
      return res.status(400).json({ success: false, error: shortItems.join(', ') });
    }

    // Shiprocket + email (non-blocking, best-effort)
    if (SHIPROCKET_ENABLED) {
      try {
        const shiprocketResult = await createShiprocketOrder({
          order_id: created.id,
          customer_name: created.customerName,
          customer_phone: created.phone,
          customer_email: created.email,
          customer_address: created.address.street,
          customer_city: created.address.city,
          customer_state: created.address.state,
          customer_pincode: created.address.pincode,
          customer_country: created.address.country,
          pickup_location: process.env.SHIPROCKET_PICKUP_LOCATION || 'Bengaluru, Karnataka',
          items: created.items.map((item: any) => ({
            name: item.name,
            sku: item.productId,
            units: item.quantity,
            selling_price: item.price,
            discount: 0,
            tax: 0,
            hsn: '',
            weight: 0.5,
          })),
          order_items: JSON.stringify(created.items),
          weight: created.items.reduce((sum: number, i: any) => sum + (i.quantity * 0.5), 0),
          payment_method: paymentMethod || 'COD',
          shipping_charges: created.shippingCharge,
          transaction_charges: 0,
          total_discount: created.discount,
          total_tax: 0,
          total_amount: created.total,
          sub_total: created.subtotal,
        });
        if (shiprocketResult.success && shiprocketResult.awbCode) {
          await storage.updateOrderStatus(created.id, created.orderStatus);
        }
      } catch (shiprocketError: any) {
        console.error('[shiprocket] Order creation failed:', shiprocketError.message);
      }
    }

    sendOrderConfirmation({
      to: created.email,
      orderId: created.id,
      customerName: created.customerName,
      total: created.total,
      paymentMethod: created.paymentMethod,
      shiprocketAwb: created.shiprocketAwb,
    }).catch(() => {});

    res.json({ success: true, message: 'Order verified and confirmed successfully', order: created });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

/* Razorpay webhook — verifies signature and updates order / stock */
app.post('/api/razorpay/webhook', async (req: any, res: any) => {
  try {
    const secret = process.env.RAZORPAY_KEY_SECRET;
    if (!secret) {
      return res.status(500).json({ success: false, error: 'Razorpay not configured' });
    }
    const sh = req.headers['x-razorpay-signature'];
    const rawBody = (req as any).rawBody || JSON.stringify(req.body);
    const expected = crypto.createHmac('sha256', secret).update(rawBody).digest('hex');
    if (!sh || expected !== sh) {
      return res.status(400).json({ success: false, error: 'Invalid webhook signature' });
    }
    const { event, payload } = req.body || {};
    const payment = payload?.payment?.entity || {};
    const orderId = payment?.order_id;
    if (event === 'payment.captured' && orderId) {
      // Mark any local order with this payment id as Dispatched (best-effort)
      try {
        const allOrders = await storage.getAllOrders();
        const local = allOrders.find((o) => o.paymentId === payment.id);
        if (local && local.orderStatus !== 'Delivered') {
          await storage.updateOrderStatus(local.id, 'Dispatched');
        }
      } catch {}
    }
    res.json({ success: true });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

/* ========================================================================
   Shipping / Pincode
   ======================================================================== */
app.post('/api/shipping/check-pincode', (_req: any, res: any) => {
  const { pincode } = _req.body;
  if (!pincode || !/^\d{6}$/.test(String(pincode))) {
    return res.status(400).json({ success: false, message: 'Please enter a valid 6-digit Indian PIN code' });
  }
  const metroPrefixes = ['11', '40', '56', '50', '70', '41', '38', '12', '20'];
  const isMetro = metroPrefixes.some((p) => String(pincode).startsWith(p));
  const estimatedDays = isMetro ? 3 : 5;
  res.json({
    success: true,
    serviceable: true,
    pincode,
    cityTier: isMetro ? 'Metro' : 'Non-Metro',
    estimatedDeliveryDays: estimatedDays,
    codAvailable: true,
    courierName: isMetro ? 'BlueDart / Delhivery Air Express' : 'Shiprocket Surface & Air Express',
  });
});

/* ========================================================================
   Custom upload
   ======================================================================== */
app.post('/api/custom-upload', authMiddleware, upload.single('artwork'), async (_req: any, res: any) => {
  try {
    const file = _req.file;
    const { imageData } = _req.body;

    if (file) {
      // Save uploaded file to public/uploads for serving
      const fs = await import('fs');
      const uploadDir = path.resolve(import.meta.dirname, 'public', 'uploads');
      if (!fs.existsSync(uploadDir)) {
        fs.mkdirSync(uploadDir, { recursive: true });
      }
      const safeName = path.basename(file.originalname).replace(/\s+/g, '_').replace(/[^a-zA-Z0-9._-]/g, '_');
      const filename = `waltier_${Date.now()}_${Math.random().toString(36).slice(2, 10)}_${safeName}`;
      const filePath = path.join(uploadDir, filename);
      fs.writeFileSync(filePath, file.buffer);
      const url = `/uploads/${filename}`;
      return res.json({
        success: true,
        url,
        filename,
        size: file.size,
        message: 'Custom artwork uploaded successfully',
      });
    }

    // Fallback to data URL (existing behaviour)
    res.json({
      success: true,
      url: imageData || '/src/assets/images/poster_crimson_ronin_1796908853515.jpg',
      message: 'Custom artwork verified and ready for print',
    });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

/* ========================================================================
   Vite dev middleware or static production build
   ======================================================================== */
const publicDir = path.resolve(import.meta.dirname, 'public');
app.use(express.static(publicDir)); // favicon.ico and other static assets

if (process.env.NODE_ENV !== 'production') {
  const vite = await createViteServer({
    server: { middlewareMode: true },
    appType: 'spa',
  });
  app.use(vite.middlewares);

  // SPA fallback: serve index.html for client-side routes & missing assets in dev
  app.get('*', (_req: any, res: any) => {
    if ((_req as any).originalUrl.startsWith('/api')) return;
    res.sendFile(path.resolve(import.meta.dirname, 'index.html'));
  });
} else {
  const distPath = path.resolve(import.meta.dirname, 'dist');
  app.use(express.static(distPath));
  app.get('*', (_req: any, res: any) => {
    res.sendFile(path.join(distPath, 'index.html'));
  });
}

// Global error handler: catches route/controller errors and returns JSON 500
app.use((err: any, _req: any, res: any, _next: any) => {
  console.error('[route error]', err?.stack || err);
  res.status(500).json({ success: false, error: err.message || 'Internal server error' });
});

async function startServer() {
  // In PostgreSQL mode, ensure all tables (incl. cart_items, wishlist, orders, newsletter) exist
  // before accepting requests. In file (db.json) mode this is a no-op.
  if (process.env.DATABASE_URL) {
    try {
      const initialized = await initDb();
      if (initialized) {
        console.log('[db] PostgreSQL tables initialized & seeded');
      } else {
        console.log('[db] PostgreSQL connected; tables already exist');
      }
    } catch (err) {
      // Seed conflicts (pre-existing tables from a prior session) are non-fatal;
      // start serving anyway — storage layer handles missing tables per-request.
      console.error('[db] init/seed skipped:', err instanceof Error ? err.message : err);
    }
  }

  app.listen(PORT, '0.0.0.0', (err?: any) => {
    if (err) {
      console.error('Failed to start server:', err.message);
      process.exit(1);
    }
    const mode = process.env.DATABASE_URL ? 'PostgreSQL' : 'file (db.json)';
    console.log(`WALTIER Poster Company server running on port ${PORT} [storage: ${mode}]`);
  });
}

startServer();
