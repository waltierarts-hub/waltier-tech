import bcrypt from 'bcryptjs';
import { SAMPLE_PRODUCTS, SAMPLE_REVIEWS, SAMPLE_COUPONS } from './src/data/mockData.ts';
import fs from 'fs';
import path from 'path';

const dbPath = path.resolve(process.cwd(), 'db.json');

const now = new Date().toISOString();

const seedAdminUser = {
  id: 'uid_admin_001',
  name: 'WALTIER Studio Admin',
  email: 'admin@waltier.in',
  password: await bcrypt.hash('admin123', 10),
  role: 'admin',
  phone: '+91 98765 43210',
  addresses: [{
    id: 'addr_1',
    street: '42, Indiranagar 100 Feet Road',
    city: 'Bengaluru',
    state: 'Karnataka',
    pincode: '560038',
    country: 'India',
    isDefault: true
  }],
  createdAt: now
};

const seedCustomerUser = {
  id: 'uid_customer_001',
  name: 'Aarav Kulkarni',
  email: 'aarav@example.com',
  password: await bcrypt.hash('customer123', 10),
  role: 'customer',
  phone: '+91 98765 43210',
  addresses: [{
    id: 'addr_1',
    street: '42, Indiranagar 100 Feet Road',
    city: 'Bengaluru',
    state: 'Karnataka',
    pincode: '560038',
    country: 'India',
    isDefault: true
  }],
  createdAt: now
};

const db = {
  users: [seedAdminUser, seedCustomerUser],
  products: SAMPLE_PRODUCTS,
  reviews: SAMPLE_REVIEWS,
  coupons: SAMPLE_COUPONS,
  orders: [],
  cart: {},
  wishlist: {},
  newsletter: [],
  settings: {
    freeShippingThreshold: 599
  },
  createdAt: now
};

fs.writeFileSync(dbPath, JSON.stringify(db, null, 2));
console.log(`Seeded ${dbPath}`);
console.log(`- products: ${db.products.length}`);
console.log(`- reviews: ${db.reviews.length}`);
console.log(`- coupons: ${db.coupons.length}`);
console.log(`- users: ${db.users.length}`);
console.log(`  admin@waltier.in / admin123`);
console.log(`  aarav@example.com / customer123`);
