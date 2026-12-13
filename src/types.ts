export type ProductCategory = 'anime-posters' | 'manga-art' | 'stickers' | 'poster-bundles' | 'framed-posters' | 'custom-prints';

export interface Product {
  id: string;
  name: string;
  category: ProductCategory;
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
  sizes: {
    name: 'A4' | 'A3' | 'A3+';
    price: number;
    dimensions: string;
  }[];
  finishes: {
    id: string;
    name: string;
    priceExtra: number;
  }[];
  frames?: {
    id: string;
    name: string;
    priceExtra: number;
  }[];
}

export interface CartItem {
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
}

export interface WishlistItem {
  productId: string;
  addedAt: string;
}

export interface Order {
  id: string;
  orderNumber: string;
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
}

export interface Review {
  id: string;
  productId?: string;
  customerName: string;
  rating: number;
  comment: string;
  date: string;
  verified: boolean;
  image?: string;
  animeTitle?: string;
}

export interface Coupon {
  code: string;
  discountPercent: number;
  minOrderAmount: number;
  description: string;
}

export interface UserProfile {
  uid: string;
  name: string;
  email: string;
  phone?: string;
  role: 'customer' | 'admin';
  addresses: {
    id: string;
    street: string;
    city: string;
    state: string;
    pincode: string;
    isDefault: boolean;
  }[];
}
