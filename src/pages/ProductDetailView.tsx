import React, { useState, useEffect } from 'react';
import { Product, Review } from '../types';
import { ProductCard } from '../components/ProductCard';
import { SAMPLE_REVIEWS } from '../data/mockData';
import { apiGetReviews, apiCreateReview, apiCheckPincode } from '../lib/api';
import {
  Star,
  ShoppingBag,
  ArrowRight,
  Check,
  MapPin,
  Heart,
  Frame,
  Image as ImageIcon,
  ShieldCheck,
  Truck,
  ChevronDown,
  ZoomIn,
  User,
  MessageCircle,
} from 'lucide-react';

interface ProductDetailViewProps {
  product: Product;
  allProducts: Product[];
  onSelectProduct: (product: Product) => void;
  onAddToCart: (product: Product, size: 'A4' | 'A3' | 'A3+', finish: string, frame?: string, qty?: number) => void;
  onBuyNow: (product: Product, size: 'A4' | 'A3' | 'A3+', finish: string, frame?: string, qty?: number) => void;
  onToggleWishlist: (productId: string) => void;
  wishlist: string[];
  user: { name?: string } | null;
  setIsAuthOpen: (open: boolean) => void;
}

export const ProductDetailView: React.FC<ProductDetailViewProps> = ({
  product,
  allProducts,
  onSelectProduct,
  onAddToCart,
  onBuyNow,
  onToggleWishlist,
  wishlist,
  user,
  setIsAuthOpen,
}) => {
  const defaultSize = product.sizes.find((s) => s.name === 'A3')?.name || product.sizes[0]?.name || 'A3';
  const [activeImage, setActiveImage] = useState(product.images[0]);
  const [previewMode, setPreviewMode] = useState<'studio' | 'wall'>('studio');
  const [isZoomed, setIsZoomed] = useState(false);
  const [selectedSize, setSelectedSize] = useState<'A4' | 'A3' | 'A3+'>(defaultSize);
  const [selectedFinish, setSelectedFinish] = useState(product.finishes[0]?.id || 'matte');
  const [selectedFrame, setSelectedFrame] = useState(product.frames ? product.frames[0]?.id : 'none');
  const [quantity, setQuantity] = useState(1);
  const [openAccordion, setOpenAccordion] = useState<'specs' | 'shipping' | null>('specs');

  // Pincode checker state
  const [pincode, setPincode] = useState('');
  const [pincodeResult, setPincodeResult] = useState<any>(null);
  const [checkingPin, setCheckingPin] = useState(false);

  // Reviews
  const [reviews, setReviews] = useState<Review[]>([]);
  const [reviewsLoaded, setReviewsLoaded] = useState(false);
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewComment, setReviewComment] = useState('');
  const [reviewError, setReviewError] = useState('');
  const [submittingReview, setSubmittingReview] = useState(false);

  useEffect(() => {
    setActiveImage(product.images[0]);
    const nextSize = product.sizes.find((s) => s.name === 'A3')?.name || product.sizes[0]?.name || 'A3';
    setSelectedSize(nextSize);
    setSelectedFinish(product.finishes[0]?.id || 'matte');
    setSelectedFrame(product.frames ? product.frames[0]?.id : 'none');
    setQuantity(1);
    setPreviewMode('studio');
  }, [product]);

  useEffect(() => {
    let cancelled = false;
    apiGetReviews(product.id).then((fetched) => {
      if (!cancelled) {
        setReviews(fetched.length > 0 ? fetched : SAMPLE_REVIEWS);
        setReviewsLoaded(true);
      }
    }).catch(() => {
      if (!cancelled) {
        setReviews(SAMPLE_REVIEWS);
        setReviewsLoaded(true);
      }
    });
    return () => { cancelled = true; };
  }, [product.id]);

  const isWishlisted = wishlist.includes(product.id);
  const sizeObj = product.sizes.find((s) => s.name === selectedSize) || product.sizes[0];
  const finishObj = product.finishes.find((f) => f.id === selectedFinish);
  const frameObj = product.frames?.find((f) => f.id === selectedFrame);

  const basePrice = sizeObj ? sizeObj.price : product.price;
  const finishPriceExtra = finishObj ? finishObj.priceExtra : 0;
  const framePriceExtra = frameObj ? frameObj.priceExtra : 0;
  const unitPrice = basePrice + finishPriceExtra + framePriceExtra;
  const mrpPrice = Math.max(product.originalPrice + finishPriceExtra + framePriceExtra, unitPrice);

  const frameBorderStyle =
    selectedFrame === 'white-minimal'
      ? 'border-[12px] border-[#EAE6DF]'
      : selectedFrame === 'walnut-oak'
      ? 'border-[12px] border-[#4A2E1B]'
      : 'border-[12px] border-[#111115]';

  const handleCheckPincode = async () => {
    if (!pincode || pincode.length !== 6) return;
    setCheckingPin(true);
    try {
      const data = await apiCheckPincode(pincode);
      // apiCheckPincode returns null on transport/parse failure — degrade gracefully
      setPincodeResult(
        data && data.success !== false
          ? { serviceable: true, cityTier: data.cityTier, estimatedDeliveryDays: data.estimatedDeliveryDays ?? 4 }
          : { serviceable: false, estimatedDeliveryDays: 4 },
      );
    } catch {
      setPincodeResult({ serviceable: false, estimatedDeliveryDays: 4 });
    } finally {
      setCheckingPin(false);
    }
  };

  const relatedProducts = allProducts
    .filter((p) => p.category === product.category && p.id !== product.id)
    .slice(0, 4);

  return (
    <div className="bg-[#050507] min-h-screen">
      <div className="max-w-[1380px] mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-14 space-y-20">
        {/* Product Main Section */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-start">
          {/* Sticky Left Gallery */}
          <div className="lg:col-span-6 lg:sticky lg:top-24 space-y-4">
            {/* View Mode Toggle */}
            <div className="flex items-center justify-between gap-2">
              <div className="inline-flex p-1 rounded-xl bg-[#0E0E14] border border-white/[0.08]">
                <button
                  type="button"
                  onClick={() => setPreviewMode('studio')}
                  className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer ${
                    previewMode === 'studio'
                      ? 'bg-[#FF1838] text-white'
                      : 'text-[#A5A1A5] hover:text-[#F5F3F3]'
                  }`}
                >
                  <ImageIcon className="w-3.5 h-3.5" />
                  <span>Artwork View</span>
                </button>
                <button
                  type="button"
                  onClick={() => setPreviewMode('wall')}
                  className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer ${
                    previewMode === 'wall'
                      ? 'bg-[#FF1838] text-white'
                      : 'text-[#A5A1A5] hover:text-[#F5F3F3]'
                  }`}
                >
                  <Frame className="w-3.5 h-3.5" />
                  <span>On Dark Wall</span>
                </button>
              </div>

              {previewMode === 'studio' && (
                <button
                  type="button"
                  onClick={() => setIsZoomed((z) => !z)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#0E0E14] border border-white/[0.08] text-xs text-[#A5A1A5] hover:text-white cursor-pointer"
                >
                  <ZoomIn className="w-3.5 h-3.5 text-[#FF5368]" />
                  <span>{isZoomed ? 'Reset Zoom' : 'Inspect Detail'}</span>
                </button>
              )}
            </div>

            {/* Stage */}
            {previewMode === 'studio' ? (
              <div
                onClick={() => setIsZoomed((z) => !z)}
                className="relative aspect-[3/4] rounded-3xl bg-[#0E0E14] border border-white/[0.09] overflow-hidden shadow-[0_24px_70px_rgba(0,0,0,0.75)] cursor-zoom-in"
              >
                <img
                  src={activeImage}
                  alt={product.name}
                  className={`w-full h-full object-cover object-center transition-transform duration-500 ${
                    isZoomed ? 'scale-150' : 'scale-100 hover:scale-[1.03]'
                  }`}
                />
              </div>
            ) : (
              <div className="relative aspect-[3/4] rounded-3xl bg-[radial-gradient(circle_at_50%_20%,#261118_0%,#0B0B10_55%,#050507_100%)] border border-white/[0.09] overflow-hidden shadow-[0_24px_70px_rgba(0,0,0,0.8)] flex flex-col items-center justify-center p-10">
                {/* Ambient Crimson LED Strip Glow */}
                <div className="absolute top-6 inset-x-16 h-1 bg-[#FF1838]/70 blur-md rounded-full" />
                <div
                  className={`relative w-[68%] aspect-[3/4] bg-[#09090D] shadow-[0_32px_60px_rgba(0,0,0,0.95),0_0_40px_rgba(255,24,56,0.16)] overflow-hidden transition-all duration-300 ${
                    selectedFrame && selectedFrame !== 'none'
                      ? frameBorderStyle
                      : 'border border-white/15'
                  }`}
                >
                  <img
                    src={activeImage}
                    alt={`${product.name} on dark room wall`}
                    className="w-full h-full object-cover"
                  />
                </div>
                <p className="mt-6 text-[11px] uppercase tracking-[0.2em] text-[#A5A1A5]">
                  Simulated Obsidian Room · {selectedSize} ({sizeObj?.dimensions})
                </p>
              </div>
            )}

            {/* Thumbnails */}
            {product.images.length > 1 && (
              <div className="flex gap-3 overflow-x-auto pb-1">
                {product.images.map((img, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => {
                      setActiveImage(img);
                      setPreviewMode('studio');
                    }}
                    className={`w-20 h-24 rounded-xl overflow-hidden border-2 transition cursor-pointer shrink-0 ${
                      activeImage === img
                        ? 'border-[#FF1838] shadow-[0_0_15px_rgba(255,24,56,0.45)]'
                        : 'border-white/10 opacity-60 hover:opacity-100'
                    }`}
                  >
                    <img src={img} alt="Thumbnail" className="w-full h-full object-cover" />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Right Configuration Panel */}
          <div className="lg:col-span-6 space-y-6">
            <div>
              <div className="flex items-center justify-between gap-4 mb-2">
                <div className="flex items-center gap-2 text-xs text-[#FF5368] uppercase font-bold tracking-[0.18em]">
                  <span>{product.anime}</span>
                  <span>·</span>
                  <span>{product.category.replace('-', ' ')}</span>
                </div>
                <button
                  type="button"
                  onClick={() => onToggleWishlist(product.id)}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold border transition cursor-pointer ${
                    isWishlisted
                      ? 'bg-[#FF1838]/15 border-[#FF1838] text-[#FF5368]'
                      : 'bg-[#0E0E14] border-white/10 text-[#A5A1A5] hover:text-white'
                  }`}
                >
                  <Heart className={`w-3.5 h-3.5 ${isWishlisted ? 'fill-current text-[#FF1838]' : ''}`} />
                  <span>{isWishlisted ? 'Saved' : 'Save'}</span>
                </button>
              </div>

              <h1 className="font-display font-extrabold text-3xl sm:text-4xl text-[#F5F3F3] leading-tight">
                {product.name}
              </h1>

              <div className="flex items-center gap-3 mt-3">
                <div className="flex items-center gap-1">
                  {[...Array(5)].map((_, i) => (
                    <Star key={i} className="w-4 h-4 text-[#FF5368] fill-[#FF5368]" />
                  ))}
                  <span className="font-mono-num font-bold text-sm text-[#F5F3F3] ml-1">
                    {product.rating.toFixed(1)}
                  </span>
                </div>
                <span className="text-xs text-[#A5A1A5]">({product.reviewsCount} verified collectors)</span>
              </div>
            </div>

            {/* Pricing */}
            <div className="flex flex-wrap items-baseline gap-3.5 pb-5 border-b border-white/[0.08]">
              <span className="font-mono-num font-extrabold text-3xl sm:text-4xl text-[#F5F3F3]">
                ₹{unitPrice}
              </span>
              {mrpPrice > unitPrice && (
                <>
                  <span className="font-mono-num text-base text-[#A5A1A5] line-through">₹{mrpPrice}</span>
                  <span className="bg-[#FF1838]/15 border border-[#FF1838]/35 text-[#FF5368] text-xs font-bold px-2.5 py-0.5 rounded-full">
                    Save {Math.round(((mrpPrice - unitPrice) / mrpPrice) * 100)}%
                  </span>
                </>
              )}
              <span className="text-xs text-emerald-400 font-medium ml-auto">
                ● In Stock · Dispatches in 24h
              </span>
            </div>

            <p className="text-sm text-[#B8B4B8] leading-relaxed">{product.description}</p>

            {/* 1. Size Selection */}
            <div className="space-y-3">
              <label className="block text-xs font-bold uppercase text-[#A5A1A5] tracking-[0.16em]">
                1. Select Print Size
              </label>
              <div className="grid grid-cols-3 gap-3">
                {product.sizes.map((sz) => (
                  <button
                    key={sz.name}
                    type="button"
                    onClick={() => setSelectedSize(sz.name)}
                    className={`p-3.5 rounded-xl border text-center transition cursor-pointer ${
                      selectedSize === sz.name
                        ? 'bg-[#FF1838]/12 border-[#FF1838] text-white shadow-[0_0_20px_-6px_rgba(255,24,56,0.6)]'
                        : 'bg-[#0E0E14] border-white/10 text-[#A5A1A5] hover:border-white/25'
                    }`}
                  >
                    <p className="font-display font-bold text-sm text-[#F5F3F3]">{sz.name}</p>
                    <p className="text-[10px] text-[#A5A1A5] mt-0.5">{sz.dimensions}</p>
                    <p className="font-mono-num text-xs font-bold text-[#FF5368] mt-1">₹{sz.price}</p>
                  </button>
                ))}
              </div>
            </div>

            {/* 2. Finish Selection */}
            <div className="space-y-3">
              <label className="block text-xs font-bold uppercase text-[#A5A1A5] tracking-[0.16em]">
                2. Archival Paper Finish
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {product.finishes.map((fin) => (
                  <button
                    key={fin.id}
                    type="button"
                    onClick={() => setSelectedFinish(fin.id)}
                    className={`p-3.5 rounded-xl border text-left transition cursor-pointer ${
                      selectedFinish === fin.id
                        ? 'bg-[#FF1838]/12 border-[#FF1838] text-white'
                        : 'bg-[#0E0E14] border-white/10 text-[#A5A1A5] hover:border-white/25'
                    }`}
                  >
                    <p className="text-xs font-semibold text-[#F5F3F3]">{fin.name}</p>
                    <p className="font-mono-num text-[11px] text-[#FF5368] mt-1">
                      {fin.priceExtra === 0 ? 'Included' : `+₹${fin.priceExtra}`}
                    </p>
                  </button>
                ))}
              </div>
            </div>

            {/* 3. Frame Selection */}
            {product.frames && product.frames.length > 0 && (
              <div className="space-y-3">
                <label className="block text-xs font-bold uppercase text-[#A5A1A5] tracking-[0.16em]">
                  3. Gallery Frame Option
                </label>
                <div className="grid grid-cols-2 gap-3">
                  {product.frames.map((fr) => (
                    <button
                      key={fr.id}
                      type="button"
                      onClick={() => setSelectedFrame(fr.id)}
                      className={`p-3.5 rounded-xl border text-left transition cursor-pointer ${
                        selectedFrame === fr.id
                          ? 'bg-[#FF1838]/12 border-[#FF1838] text-white'
                          : 'bg-[#0E0E14] border-white/10 text-[#A5A1A5] hover:border-white/25'
                      }`}
                    >
                      <p className="text-xs font-semibold text-[#F5F3F3]">{fr.name}</p>
                      <p className="font-mono-num text-[11px] text-[#FF5368] mt-1">
                        {fr.priceExtra === 0 ? 'Included' : `+₹${fr.priceExtra}`}
                      </p>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Quantity & CTA Buttons */}
            <div className="space-y-3.5 pt-4 border-t border-white/[0.08]">
              <div className="flex items-center gap-3">
                <div className="flex items-center border border-white/15 rounded-xl overflow-hidden bg-[#0E0E14]">
                  <button
                    type="button"
                    onClick={() => setQuantity(Math.max(1, quantity - 1))}
                    className="px-4 py-3.5 text-sm text-[#A5A1A5] hover:text-white cursor-pointer"
                  >
                    −
                  </button>
                  <span className="px-4 font-mono-num text-sm font-bold text-[#F5F3F3]">{quantity}</span>
                  <button
                    type="button"
                    onClick={() => setQuantity(quantity + 1)}
                    className="px-4 py-3.5 text-sm text-[#A5A1A5] hover:text-white cursor-pointer"
                  >
                    +
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() =>
                    onAddToCart(product, selectedSize, finishObj?.name || 'Museum Matte Laminate', frameObj?.name, quantity)
                  }
                  className="flex-1 bg-[#14141D] hover:bg-[#1D1D29] text-[#F5F3F3] border border-white/15 hover:border-[#FF1838]/60 py-3.5 rounded-xl font-display font-semibold text-sm flex items-center justify-center gap-2 transition cursor-pointer"
                >
                  <ShoppingBag className="w-4 h-4 text-[#FF1838]" />
                  <span>Add to Cart · ₹{unitPrice * quantity}</span>
                </button>
              </div>

              <button
                type="button"
                onClick={() =>
                  onBuyNow(product, selectedSize, finishObj?.name || 'Museum Matte Laminate', frameObj?.name, quantity)
                }
                className="glow-crimson w-full bg-gradient-to-r from-[#FF1838] to-[#D6112C] hover:from-[#FF2C49] hover:to-[#FF1838] text-white py-3.5 rounded-xl font-display font-semibold text-sm flex items-center justify-center gap-2 transition cursor-pointer"
              >
                <span>Buy Now — Express Checkout</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>

            {/* Delivery PIN Code Checker */}
            <div className="bg-[#0E0E14] border border-white/[0.08] p-4 rounded-2xl space-y-3">
              <div className="flex items-center gap-2 text-xs font-semibold text-[#F5F3F3]">
                <MapPin className="w-4 h-4 text-[#FF1838]" />
                <span>Check Pan-India Delivery & COD</span>
              </div>
              <div className="flex gap-2">
                <input
                  type="text"
                  maxLength={6}
                  placeholder="Enter 6-digit PIN (e.g. 560001)"
                  value={pincode}
                  onChange={(e) => setPincode(e.target.value.replace(/\D/g, ''))}
                  className="flex-1 bg-[#07070A] border border-white/10 focus:border-[#FF1838] rounded-xl px-3.5 py-2.5 text-xs font-mono-num text-[#F5F3F3] focus:outline-none"
                />
                <button
                  type="button"
                  onClick={handleCheckPincode}
                  disabled={checkingPin || pincode.length !== 6}
                  className="bg-[#FF1838] hover:bg-[#E01130] disabled:opacity-40 text-xs font-semibold px-5 py-2.5 rounded-xl text-white transition cursor-pointer"
                >
                  {checkingPin ? 'Checking...' : 'Check'}
                </button>
              </div>
              {pincodeResult && (
                <div className="text-xs space-y-1 pt-1 text-[#A5A1A5]">
                  <p className="text-emerald-400 font-semibold">
                    ✓ Serviceable by Shiprocket Express ({pincodeResult.cityTier || 'India'})
                  </p>
                  <p>
                    Estimated Arrival:{' '}
                    <strong className="text-[#F5F3F3]">
                      {pincodeResult.estimatedDeliveryDays}–{pincodeResult.estimatedDeliveryDays + 2} business days
                    </strong>
                  </p>
                  <p>UPI, Cards & Cash on Delivery (COD) supported</p>
                </div>
              )}
            </div>

            {/* Expandable Specs & Shipping */}
            <div className="space-y-2.5">
              <div className="rounded-2xl bg-[#0E0E14] border border-white/[0.08] overflow-hidden">
                <button
                  type="button"
                  onClick={() => setOpenAccordion(openAccordion === 'specs' ? null : 'specs')}
                  className="w-full px-5 py-4 flex items-center justify-between text-xs font-bold uppercase tracking-wider text-[#F5F3F3] cursor-pointer"
                >
                  <span className="flex items-center gap-2">
                    <ShieldCheck className="w-4 h-4 text-[#FF1838]" />
                    Paper & Print Specifications
                  </span>
                  <ChevronDown
                    className={`w-4 h-4 text-[#A5A1A5] transition-transform ${
                      openAccordion === 'specs' ? 'rotate-180 text-[#FF1838]' : ''
                    }`}
                  />
                </button>
                {openAccordion === 'specs' && (
                  <div className="px-5 pb-4 grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs text-[#B8B4B8] border-t border-white/[0.06] pt-3">
                    {product.features.map((feat, idx) => (
                      <div key={idx} className="flex items-center gap-2">
                        <Check className="w-3.5 h-3.5 text-[#FF1838] shrink-0" />
                        <span>{feat}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="rounded-2xl bg-[#0E0E14] border border-white/[0.08] overflow-hidden">
                <button
                  type="button"
                  onClick={() => setOpenAccordion(openAccordion === 'shipping' ? null : 'shipping')}
                  className="w-full px-5 py-4 flex items-center justify-between text-xs font-bold uppercase tracking-wider text-[#F5F3F3] cursor-pointer"
                >
                  <span className="flex items-center gap-2">
                    <Truck className="w-4 h-4 text-[#FF1838]" />
                    Packaging & Replacement Guarantee
                  </span>
                  <ChevronDown
                    className={`w-4 h-4 text-[#A5A1A5] transition-transform ${
                      openAccordion === 'shipping' ? 'rotate-180 text-[#FF1838]' : ''
                    }`}
                  />
                </button>
                {openAccordion === 'shipping' && (
                  <div className="px-5 pb-4 text-xs text-[#B8B4B8] space-y-1.5 border-t border-white/[0.06] pt-3 leading-relaxed">
                    <p>• Unframed prints ship rolled in double-walled crush-proof hard spiral tubes.</p>
                    <p>• Framed editions ship flat with reinforced EVA foam corner guards and acrylic protection film.</p>
                    <p>• Free 48-hour replacement if any damage occurs during transit.</p>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Collector Reviews */}
        <section className="pt-12 border-t border-white/[0.08] space-y-6">
          <div className="flex items-center justify-between">
            <div className="space-y-0.5">
              <h2 className="font-display font-bold text-2xl text-[#F5F3F3]">Collector Reviews</h2>
              <span className="text-xs text-[#A5A1A5]">{reviews.length} reviews across WALTIER editions</span>
            </div>
            {user && (
              <button
                type="button"
                onClick={() => {
                  setReviewRating(5);
                  setReviewComment('');
                }}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-[#0E0E14] border border-white/[0.1] text-xs text-[#F5F3F3] hover:text-white cursor-pointer"
              >
                <MessageCircle className="w-4 h-4" />
                <span>Write a review</span>
              </button>
            )}
          </div>

          {user ? (
            <div className="bg-[#0E0E14] border border-white/[0.08] p-6 rounded-3xl space-y-4">
              <div className="flex items-center gap-3">
                <div className="flex items-center gap-0.5">
                  {[...Array(5)].map((_, i) => (
                    <Star
                      key={i}
                      className={`w-5 h-5 cursor-pointer ${i < reviewRating ? 'text-[#FF5368] fill-[#FF5368]' : 'text-[#A5A1A5]'}`}
                      onClick={() => setReviewRating(i + 1)}
                    />
                  ))}
                </div>
                <span className="text-xs text-[#A5A1A5]">{reviewRating} ★</span>
              </div>
              <textarea
                value={reviewComment}
                onChange={(e) => setReviewComment(e.target.value)}
                placeholder="Share your WALTIER collector experience…"
                rows={3}
                className="w-full bg-[#08080C] border border-white/10 focus:border-[#FF1838] rounded-xl px-4 py-3 text-xs text-[#F5F3F3] focus:outline-none resize-none"
              ></textarea>
              {reviewError && (
                <p className="text-[#FF5368] text-xs font-medium mb-2">{reviewError}</p>
              )}
              <button
                onClick={async () => {
                  if (!reviewComment.trim()) return;
                  setSubmittingReview(true);
                  try {
                    const newReview = await apiCreateReview(product.id, reviewRating, reviewComment.trim(), product.anime);
                    setReviews((prev) => [newReview, ...prev]);
                    setReviewComment('');
                    setReviewRating(5);
                  } catch (err: any) {
                    setReviewError(err?.message || 'Failed to submit review. Please try again.');
                  } finally {
                    setSubmittingReview(false);
                  }
                }}
                disabled={submittingReview || !reviewComment.trim()}
                className="glow-crimson w-full bg-gradient-to-r from-[#FF1838] to-[#D6112C] hover:from-[#FF2C49] hover:to-[#FF1838] disabled:opacity-50 text-white py-3 rounded-xl font-display font-semibold text-xs flex items-center justify-center gap-2 transition cursor-pointer"
              >
                {submittingReview ? 'Posting…' : 'Post Review'}
              </button>
            </div>
          ) : (
            <div className="bg-[#0E0E14] border border-white/[0.08] p-6 rounded-3xl text-center space-y-2 text-xs text-[#A5A1A5]">
              <p>Sign in to share your own review.</p>
              <button
                onClick={() => setIsAuthOpen(true)}
                className="text-[#FF5368] font-semibold underline hover:text-white cursor-pointer"
              >
                Sign In
              </button>
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5 mt-6">
            {reviews.map((rev) => (
              <div key={rev.id} className="p-5 rounded-2xl bg-[#0E0E14] border border-white/[0.07] space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-0.5">
                    {[...Array(rev.rating)].map((_, idx) => (
                      <Star key={idx} className="w-3.5 h-3.5 text-[#FF5368] fill-[#FF5368]" />
                    ))}
                  </div>
                  <span className="text-[11px] text-[#A5A1A5]">{rev.date}</span>
                </div>
                <p className="text-xs text-[#D5D0D5] leading-relaxed">"{rev.comment}"</p>
                <p className="text-xs font-semibold text-[#F5F3F3] pt-2 border-t border-white/[0.06]">
                  {rev.customerName}
                </p>
              </div>
            ))}
          </div>
        </section>

        {/* Related Products */}
        {relatedProducts.length > 0 && (
          <section className="space-y-6 pt-12 border-t border-white/[0.08]">
            <h2 className="font-display font-bold text-2xl text-[#F5F3F3]">You Might Also Like</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 sm:gap-6">
              {relatedProducts.map((rp) => (
                <ProductCard
                  key={rp.id}
                  product={rp}
                  onSelectProduct={onSelectProduct}
                  onAddToCart={onAddToCart}
                  onToggleWishlist={onToggleWishlist}
                  isWishlisted={wishlist.includes(rp.id)}
                />
              ))}
            </div>
          </section>
        )}
      </div>
    </div>
  );
};
