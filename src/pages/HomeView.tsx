import React, { useState, useEffect } from 'react';
import {
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  ShoppingCart,
  Wand2,
  Gem,
  ShieldCheck,
  Zap,
  Crown,
  Sparkles,
  Star,
  CheckCircle2,
  Layers,
  PackageCheck,
  Frame,
  Flame,
  TrendingUp,
  Clock,
  Layers3,
} from 'lucide-react';
import { Product, ProductCategory } from '../types';
import { ProductCard } from '../components/ProductCard';
import { BRAND_ASSETS, SAMPLE_REVIEWS, ROOM_GALLERY } from '../data/mockData';

interface HomeViewProps {
  products: Product[];
  onSelectProduct: (product: Product) => void;
  onAddToCart: (product: Product, size?: 'A4' | 'A3' | 'A3+', finish?: string, frame?: string, qty?: number) => void;
  onToggleWishlist: (productId: string) => void;
  wishlist: string[];
  setCurrentView: (view: string) => void;
  onSelectCategory: (cat: ProductCategory | 'all') => void;
}

interface HeroSlide {
  id: string;
  image: string;
  badge: string;
  line1: string;
  accentWord: string;
  line2End: string;
  subtitle: string;
  scriptLine1: string;
  scriptLine2: string;
  katakana: string;
  imagePosition: string;
}

const HERO_SLIDES: HeroSlide[] = [
  {
    id: 'blood-moon',
    image: BRAND_ASSETS.heroBloodMoon,
    badge: 'POSTER COMPANY',
    line1: 'Elevate Your Space.',
    accentWord: 'Unleash',
    line2End: 'The Art.',
    subtitle:
      'Museum-grade 300 GSM art card posters, high-contrast manga panels, and bespoke custom prints crafted with precision for uncompromising collectors.',
    scriptLine1: 'Dream',
    scriptLine2: 'Bigger',
    katakana: 'ワルティア',
    imagePosition: 'object-center md:object-right',
  },
  {
    id: 'crimson-ronin',
    image: BRAND_ASSETS.crimsonRonin,
    badge: 'LIMITED ARCHIVAL SERIES',
    line1: 'Forged In Shadow.',
    accentWord: 'Ignite',
    line2End: 'Your Wall.',
    subtitle:
      'Deep obsidian blacks and blazing crimson pigment inks sealed beneath anti-glare matte lamination for zero reflection under LED gaming setups.',
    scriptLine1: 'Stay',
    scriptLine2: 'Fierce',
    katakana: '紅の侍',
    imagePosition: 'object-center',
  },
  {
    id: 'torii-twilight',
    image: BRAND_ASSETS.toriiTwilight,
    badge: 'COLLECTOR BUNDLES',
    line1: 'Curated For',
    accentWord: 'Obsidian',
    line2End: 'Spaces.',
    subtitle:
      'Transform your bedroom or studio in one drop. Mix A3 & A3+ gallery sets starting at ₹299 with crush-proof tube delivery across India.',
    scriptLine1: 'Own The',
    scriptLine2: 'Night',
    katakana: '静寂の門',
    imagePosition: 'object-center',
  },
];

const CATEGORY_CARDS: {
  id: ProductCategory;
  title: string;
  subtitle: string;
  image: string;
  borderClass: string;
  glowClass: string;
  tintClass: string;
  imageClass?: string;
}[] = [
  {
    id: 'anime-posters',
    title: 'Anime Posters',
    subtitle: '350+ Designs',
    image: BRAND_ASSETS.crimsonRonin,
    borderClass: 'border-[#FF1838]/35 hover:border-[#FF1838]',
    glowClass: 'hover:shadow-[0_14px_38px_-10px_rgba(255,24,56,0.5)]',
    tintClass: 'from-[#090406] via-[#26060C]/45 to-transparent',
  },
  {
    id: 'manga-art',
    title: 'Manga Art Panels',
    subtitle: '150+ Panels',
    image: BRAND_ASSETS.voidSorcerer,
    borderClass: 'border-violet-500/35 hover:border-violet-400',
    glowClass: 'hover:shadow-[0_14px_38px_-10px_rgba(139,92,246,0.48)]',
    tintClass: 'from-[#080512] via-[#1C0D38]/45 to-transparent',
  },
  {
    id: 'poster-bundles',
    title: 'Poster Bundles',
    subtitle: 'Save Up to 65%',
    image: BRAND_ASSETS.toriiTwilight,
    borderClass: 'border-indigo-400/35 hover:border-indigo-400',
    glowClass: 'hover:shadow-[0_14px_38px_-10px_rgba(99,102,241,0.48)]',
    tintClass: 'from-[#070814] via-[#171238]/45 to-transparent',
  },
  {
    id: 'framed-posters',
    title: 'Framed Art',
    subtitle: 'Ready to Hang',
    image: BRAND_ASSETS.seinenInkBlade,
    borderClass: 'border-white/20 hover:border-white/55',
    glowClass: 'hover:shadow-[0_14px_38px_-10px_rgba(245,243,243,0.22)]',
    tintClass: 'from-[#070709] via-[#15151A]/45 to-transparent',
  },
  {
    id: 'stickers',
    title: 'Vinyl Stickers',
    subtitle: 'Waterproof Decals',
    image: BRAND_ASSETS.heroBloodMoon,
    borderClass: 'border-amber-500/35 hover:border-amber-400',
    glowClass: 'hover:shadow-[0_14px_38px_-10px_rgba(245,158,11,0.45)]',
    tintClass: 'from-[#100904] via-[#451A03]/45 to-amber-500/10',
    imageClass: 'saturate-125 hue-rotate-15',
  },
  {
    id: 'custom-prints',
    title: 'Custom Prints',
    subtitle: 'Your Own Art',
    image: BRAND_ASSETS.darkRoomGallery,
    borderClass: 'border-fuchsia-500/35 hover:border-fuchsia-400',
    glowClass: 'hover:shadow-[0_14px_38px_-10px_rgba(192,38,211,0.45)]',
    tintClass: 'from-[#0B0514] via-[#2E1065]/45 to-transparent',
  },
];

type ShowcaseTab = 'bestsellers' | 'trending' | 'new' | 'bundles';

export const HomeView: React.FC<HomeViewProps> = ({
  products,
  onSelectProduct,
  onAddToCart,
  onToggleWishlist,
  wishlist,
  setCurrentView,
  onSelectCategory,
}) => {
  const [heroIndex, setHeroIndex] = useState(0);
  const [activeTab, setActiveTab] = useState<ShowcaseTab>('bestsellers');

  useEffect(() => {
    const timer = setInterval(() => {
      setHeroIndex((prev) => (prev + 1) % HERO_SLIDES.length);
    }, 8500);
    return () => clearInterval(timer);
  }, []);

  const currentSlide = HERO_SLIDES[heroIndex];

  const handlePrevSlide = () => {
    setHeroIndex((prev) => (prev - 1 + HERO_SLIDES.length) % HERO_SLIDES.length);
  };

  const handleNextSlide = () => {
    setHeroIndex((prev) => (prev + 1) % HERO_SLIDES.length);
  };

  const getTabProducts = (): Product[] => {
    switch (activeTab) {
      case 'bestsellers':
        return products.filter((p) => p.isBestseller).slice(0, 8);
      case 'trending':
        return products.filter((p) => p.tags.includes('Trending') || p.rating >= 4.9).slice(0, 8);
      case 'new':
        return products.filter((p) => p.tags.includes('New Arrival') || p.isFeatured).slice(0, 8);
      case 'bundles':
        return products.filter((p) => p.category === 'poster-bundles' || p.category === 'framed-posters').slice(0, 8);
      default:
        return products.slice(0, 8);
    }
  };

  const showcaseProducts = getTabProducts();

  return (
    <div className="bg-[#050507] text-[#F5F3F3] overflow-x-hidden">
      {/* ===================================================================== */}
      {/* 1. FULL-BLEED CINEMATIC PANORAMIC HERO                                */}
      {/* ===================================================================== */}
      <section className="relative min-h-[640px] lg:min-h-[720px] flex flex-col justify-between overflow-hidden bg-[#050507]">
        {/* Background Artwork Layer */}
        <div className="absolute inset-0 z-0">
          <img
            key={currentSlide.id}
            src={currentSlide.image}
            alt={currentSlide.line1}
            className={`w-full h-full object-cover ${currentSlide.imagePosition} scale-[1.02] transition-all duration-1000 ease-out`}
          />
          {/* Deep left obsidian vignette for razor-sharp typography legibility */}
          <div className="absolute inset-0 bg-gradient-to-r from-[#050507] via-[#050507]/85 sm:via-[#050507]/75 lg:via-[#050507]/45 to-transparent" />
          {/* Bottom merge gradient into page background */}
          <div className="absolute inset-0 bg-gradient-to-t from-[#050507] via-[#050507]/35 to-[#050507]/40" />
          {/* Atmospheric crimson ambient glow */}
          <div className="absolute -left-24 top-1/4 w-[420px] h-[420px] rounded-full bg-[#FF1838]/12 blur-[130px] pointer-events-none" />
          <div className="absolute right-10 top-12 w-[380px] h-[380px] rounded-full bg-[#FF1838]/18 blur-[120px] pointer-events-none" />
        </div>

        {/* Subtle Floating Crimson Ember Particles */}
        <div className="absolute inset-0 z-[1] pointer-events-none overflow-hidden">
          <span className="ember-dot w-1.5 h-1.5 left-[12%] bottom-[18%]" style={{ animationDelay: '0s' }} />
          <span className="ember-dot w-1 h-1 left-[34%] bottom-[26%]" style={{ animationDelay: '1.6s' }} />
          <span className="ember-dot w-2 h-2 left-[55%] bottom-[14%]" style={{ animationDelay: '0.8s' }} />
          <span className="ember-dot w-1 h-1 left-[76%] bottom-[32%]" style={{ animationDelay: '2.4s' }} />
          <span className="ember-dot w-1.5 h-1.5 left-[88%] bottom-[22%]" style={{ animationDelay: '3.2s' }} />
        </div>

        {/* Vertical Japanese Typography Accent (Top-Right) */}
        <div
          aria-hidden="true"
          className="hidden lg:flex flex-col items-center gap-1 absolute right-8 top-14 z-10 select-none pointer-events-none opacity-45"
        >
          {currentSlide.katakana.split('').map((char, idx) => (
            <span
              key={idx}
              className="text-xl font-bold text-[#F5F3F3]/60 tracking-widest leading-tight"
            >
              {char}
            </span>
          ))}
        </div>

        {/* Main Hero Content Container */}
        <div className="relative z-10 max-w-[1380px] w-full mx-auto px-4 sm:px-6 lg:px-8 pt-12 sm:pt-16 lg:pt-20 pb-8 flex-1 flex flex-col justify-center">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-end">
            {/* Left Copy Block */}
            <div className="lg:col-span-7 space-y-6">
              {/* Brand Eyebrow Pill */}
              <div className="inline-flex items-center gap-2.5 px-4 py-1.5 rounded-full bg-[#09090D]/80 border border-white/10 backdrop-blur-md">
                <Sparkles className="w-3.5 h-3.5 text-[#FF1838]" />
                <span className="text-[11px] font-bold tracking-[0.22em] uppercase">
                  <span className="text-[#FF1838]">WALTIER</span>{' '}
                  <span className="text-[#F5F3F3]/90">{currentSlide.badge}</span>
                </span>
              </div>

              {/* Cinematic Headline */}
              <h1 className="font-display font-extrabold italic tracking-tight leading-[1.02] text-[2.75rem] sm:text-6xl lg:text-[4.6rem] text-[#F5F3F3] drop-shadow-[0_10px_28px_rgba(0,0,0,0.85)]">
                <span className="block">{currentSlide.line1}</span>
                <span className="block mt-1">
                  <span className="relative inline-block text-[#FF1838] mr-3 sm:mr-4">
                    {currentSlide.accentWord}
                    <span className="absolute left-0 -bottom-1 w-full h-[3px] bg-gradient-to-r from-[#FF1838] via-[#FF5368] to-transparent rounded-full shadow-[0_0_14px_#FF1838]" />
                  </span>
                  <span>{currentSlide.line2End}</span>
                </span>
              </h1>

              {/* Description */}
              <p className="text-[#C8C3C8] text-sm sm:text-base lg:text-[17px] leading-relaxed max-w-xl font-normal">
                {currentSlide.subtitle}
              </p>

              {/* Action Buttons */}
              <div className="flex flex-wrap items-center gap-3.5 pt-2">
                <button
                  onClick={() => {
                    onSelectCategory('all');
                    setCurrentView('shop');
                  }}
                  className="glow-crimson inline-flex items-center justify-center gap-2.5 px-7 py-3.5 rounded-full bg-gradient-to-r from-[#FF1838] to-[#D6112C] hover:from-[#FF2C49] hover:to-[#FF1838] text-white font-semibold text-sm sm:text-[15px] tracking-wide transition-all duration-300 cursor-pointer active:scale-[0.98]"
                >
                  <ShoppingCart className="w-4 h-4" />
                  <span>Explore Masterpieces</span>
                  <ArrowRight className="w-4 h-4" />
                </button>

                <button
                  onClick={() => setCurrentView('custom-builder')}
                  className="relative inline-flex items-center justify-center gap-2.5 px-7 py-3.5 rounded-full bg-[#0D0D13]/85 hover:bg-[#161620] text-[#F5F3F3] border border-white/15 hover:border-[#FF1838]/60 backdrop-blur-md font-semibold text-sm sm:text-[15px] transition-all duration-300 cursor-pointer active:scale-[0.98]"
                >
                  <Wand2 className="w-4 h-4 text-[#FF5368]" />
                  <span>Custom Poster Builder</span>
                  <span className="absolute -top-2 right-4 px-2 py-0.5 rounded-full bg-[#FF1838] text-[9px] font-extrabold tracking-widest uppercase text-white shadow-[0_0_12px_rgba(255,24,56,0.75)]">
                    NEW
                  </span>
                </button>
              </div>
            </div>

            {/* Right-Bottom Handwritten Accent & Slide Controls */}
            <div className="lg:col-span-5 flex flex-row lg:flex-col items-end justify-between lg:justify-end gap-5 pb-1">
              <div className="hidden sm:block text-right -rotate-6 select-none pointer-events-none">
                <p className="font-script text-4xl xl:text-5xl font-bold leading-none drop-shadow-[0_6px_16px_rgba(0,0,0,0.85)]">
                  <span className="text-[#FF1838]">{currentSlide.scriptLine1}</span>{' '}
                  <span className="text-[#F5F3F3]">{currentSlide.scriptLine2}</span>
                </p>
                <div className="mt-1 h-[2px] w-36 ml-auto bg-gradient-to-r from-[#FF1838] via-[#FF5368] to-transparent rounded-full opacity-90" />
              </div>

              <div className="flex items-center gap-2.5 ml-auto">
                <div className="hidden sm:flex items-center gap-1.5 mr-2">
                  {HERO_SLIDES.map((s, idx) => (
                    <button
                      key={s.id}
                      onClick={() => setHeroIndex(idx)}
                      aria-label={`Hero slide ${idx + 1}`}
                      className={`h-1.5 rounded-full transition-all duration-300 cursor-pointer ${
                        idx === heroIndex
                          ? 'w-7 bg-[#FF1838] shadow-[0_0_10px_#FF1838]'
                          : 'w-2 bg-white/25 hover:bg-white/50'
                      }`}
                    />
                  ))}
                </div>
                <button
                  onClick={handlePrevSlide}
                  aria-label="Previous slide"
                  className="w-10 h-10 rounded-full bg-[#0B0B10]/80 hover:bg-[#FF1838] border border-white/15 hover:border-[#FF1838] text-[#F5F3F3] flex items-center justify-center backdrop-blur-md transition-all cursor-pointer"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <button
                  onClick={handleNextSlide}
                  aria-label="Next slide"
                  className="w-10 h-10 rounded-full bg-[#0B0B10]/80 hover:bg-[#FF1838] border border-white/15 hover:border-[#FF1838] text-[#F5F3F3] flex items-center justify-center backdrop-blur-md transition-all cursor-pointer"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* ===================================================================== */}
        {/* 2. TRUST INDICATORS — GLASSMORPHISM BAR                               */}
        {/* ===================================================================== */}
        <div className="relative z-10 max-w-[1380px] w-full mx-auto px-4 sm:px-6 lg:px-8 pb-10">
          {/* Glowing crimson arc line accent behind trust bar */}
          <div className="absolute left-0 right-0 top-1/2 -translate-y-1/2 h-[1px] bg-gradient-to-r from-transparent via-[#FF1838]/40 to-transparent pointer-events-none" />

          <div className="relative rounded-2xl bg-[#100A0D]/80 backdrop-blur-xl border border-[#FF1838]/20 shadow-[0_20px_50px_rgba(0,0,0,0.65)] grid grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 lg:divide-x divide-white/10 overflow-hidden">
            <div className="flex items-center gap-3.5 px-5 sm:px-7 py-5">
              <div className="w-10 h-10 rounded-xl bg-[#FF1838]/12 border border-[#FF1838]/25 flex items-center justify-center shrink-0">
                <Gem className="w-5 h-5 text-[#FF5368]" />
              </div>
              <div>
                <p className="font-display font-bold text-base sm:text-lg text-[#F5F3F3] leading-tight">
                  4.9<span className="text-[#FF5368] ml-0.5">★</span>
                </p>
                <p className="text-xs text-[#A5A1A5] mt-0.5">Over 10,000+ Collectors</p>
              </div>
            </div>

            <div className="flex items-center gap-3.5 px-5 sm:px-7 py-5">
              <div className="w-10 h-10 rounded-xl bg-[#FF1838]/12 border border-[#FF1838]/25 flex items-center justify-center shrink-0">
                <ShieldCheck className="w-5 h-5 text-[#FF1838]" />
              </div>
              <div>
                <p className="font-display font-bold text-base sm:text-lg text-[#F5F3F3] leading-tight">
                  300 GSM
                </p>
                <p className="text-xs text-[#A5A1A5] mt-0.5">Ultra Thick Cardstock</p>
              </div>
            </div>

            <div className="flex items-center gap-3.5 px-5 sm:px-7 py-5">
              <div className="w-10 h-10 rounded-xl bg-[#FF1838]/12 border border-[#FF1838]/25 flex items-center justify-center shrink-0">
                <Zap className="w-5 h-5 text-[#FF1838]" />
              </div>
              <div>
                <p className="font-display font-bold text-base sm:text-lg text-[#F5F3F3] leading-tight">
                  3–5 Days
                </p>
                <p className="text-xs text-[#A5A1A5] mt-0.5">Fast Pan-India Shipping</p>
              </div>
            </div>

            <div className="flex items-center gap-3.5 px-5 sm:px-7 py-5">
              <div className="w-10 h-10 rounded-xl bg-[#FF1838]/12 border border-[#FF1838]/25 flex items-center justify-center shrink-0">
                <Crown className="w-5 h-5 text-[#FF5368]" />
              </div>
              <div>
                <p className="font-display font-bold text-base sm:text-lg text-[#F5F3F3] leading-tight">
                  Premium Quality
                </p>
                <p className="text-xs text-[#A5A1A5] mt-0.5">Because You Deserve Better</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ===================================================================== */}
      {/* 3. SHOP BY CATEGORY — 6 CINEMATIC CARDS                               */}
      {/* ===================================================================== */}
      <section className="relative py-14 sm:py-20 bg-[#050507]">
        <div className="max-w-[1380px] mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-9">
            <div>
              <div className="flex items-center gap-2.5 mb-2">
                <span className="w-6 h-[2px] bg-[#FF1838] rounded-full" />
                <span className="text-[11px] font-bold tracking-[0.22em] uppercase text-[#FF1838]">
                  CURATED CATALOG
                </span>
              </div>
              <h2 className="font-display font-extrabold text-3xl sm:text-4xl tracking-tight text-[#F5F3F3]">
                Shop by <span className="text-[#FF1838]">Category</span>
              </h2>
              <p className="text-sm text-[#A5A1A5] mt-1.5">
                Discover stunning genres and find your perfect poster.
              </p>
            </div>

            <button
              onClick={() => {
                onSelectCategory('all');
                setCurrentView('shop');
              }}
              className="self-start sm:self-auto inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#10090C] hover:bg-[#FF1838] border border-[#FF1838]/40 text-xs sm:text-sm font-semibold text-[#F5F3F3] transition-all duration-300 cursor-pointer shadow-[0_0_24px_-6px_rgba(255,24,56,0.45)]"
            >
              <span>View All Categories</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
            {CATEGORY_CARDS.map((cat) => (
              <button
                key={cat.id}
                onClick={() => {
                  if (cat.id === 'custom-prints') {
                    setCurrentView('custom-builder');
                  } else {
                    onSelectCategory(cat.id);
                  }
                }}
                className={`group relative h-[220px] sm:h-[240px] rounded-2xl overflow-hidden border text-left transition-all duration-500 cursor-pointer bg-[#0E0E13] ${cat.borderClass} ${cat.glowClass}`}
              >
                <img
                  src={cat.image}
                  alt={cat.title}
                  loading="lazy"
                  className={`absolute inset-0 w-full h-full object-cover transition-transform duration-700 ease-out group-hover:scale-110 ${cat.imageClass || ''}`}
                />
                <div className={`absolute inset-0 bg-gradient-to-t ${cat.tintClass}`} />
                <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/35 to-transparent" />

                <div className="relative z-10 h-full p-4 flex flex-col justify-end">
                  <div className="flex items-end justify-between gap-2">
                    <div>
                      <h3 className="font-display font-bold text-base sm:text-[17px] text-[#F5F3F3] group-hover:text-white leading-tight">
                        {cat.title}
                      </h3>
                      <p className="text-xs text-[#C7C2C7] mt-1">{cat.subtitle}</p>
                    </div>
                    <span className="w-8 h-8 rounded-full bg-black/55 border border-white/25 group-hover:bg-[#FF1838] group-hover:border-[#FF1838] text-white flex items-center justify-center shrink-0 transition-all duration-300 group-hover:translate-x-0.5">
                      <ArrowRight className="w-3.5 h-3.5" />
                    </span>
                  </div>
                </div>
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* ===================================================================== */}
      {/* 4. BEST SELLERS / TRENDING / NEW ARRIVALS / BUNDLES (OBSIDIAN GRID)   */}
      {/* ===================================================================== */}
      <section className="relative py-16 sm:py-24 bg-[#07070A] border-y border-white/[0.06]">
        <div className="max-w-[1380px] mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-10">
            <div>
              <div className="flex items-center gap-2.5 mb-2">
                <span className="w-6 h-[2px] bg-[#FF1838] rounded-full" />
                <span className="text-[11px] font-bold tracking-[0.22em] uppercase text-[#FF1838]">
                  WALL ART ARCHIVE
                </span>
              </div>
              <h2 className="font-display font-extrabold text-3xl sm:text-4xl tracking-tight text-[#F5F3F3]">
                Collector <span className="text-[#FF1838]">Masterpieces</span>
              </h2>
              <p className="text-sm text-[#A5A1A5] mt-1.5">
                Heavyweight 300 GSM prints engineered for deep obsidian walls and crisp detail.
              </p>
            </div>

            {/* Interactive Tab Switcher */}
            <div className="flex flex-wrap items-center gap-2 p-1.5 rounded-2xl bg-[#101016] border border-white/[0.08]">
              {[
                { id: 'bestsellers' as ShowcaseTab, label: 'Best Sellers', icon: Flame },
                { id: 'trending' as ShowcaseTab, label: 'Trending Now', icon: TrendingUp },
                { id: 'new' as ShowcaseTab, label: 'New Arrivals', icon: Clock },
                { id: 'bundles' as ShowcaseTab, label: 'Bundles & Framed', icon: Layers3 },
              ].map((tab) => {
                const Icon = tab.icon;
                const active = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    onClick={() => setActiveTab(tab.id)}
                    className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold transition-all cursor-pointer ${
                      active
                        ? 'bg-[#FF1838] text-white shadow-[0_0_20px_-4px_rgba(255,24,56,0.7)]'
                        : 'text-[#A5A1A5] hover:text-[#F5F3F3] hover:bg-white/[0.04]'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5" />
                    <span>{tab.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 sm:gap-6">
            {showcaseProducts.map((product) => (
              <ProductCard
                key={product.id}
                product={product}
                onSelectProduct={onSelectProduct}
                onAddToCart={onAddToCart}
                onToggleWishlist={onToggleWishlist}
                isWishlisted={wishlist.includes(product.id)}
              />
            ))}
          </div>

          <div className="mt-12 text-center">
            <button
              onClick={() => {
                onSelectCategory('all');
                setCurrentView('shop');
              }}
              className="inline-flex items-center gap-2.5 px-8 py-3.5 rounded-full bg-[#101016] hover:bg-[#FF1838] border border-white/15 hover:border-[#FF1838] text-sm font-semibold text-[#F5F3F3] transition-all duration-300 cursor-pointer"
            >
              <span>Browse Full Collection ({products.length} Editions)</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </section>

      {/* ===================================================================== */}
      {/* 5. EXCLUSIVE BUNDLES & CUSTOM POSTER BUILDER SPOTLIGHT                */}
      {/* ===================================================================== */}
      <section className="py-16 sm:py-24 bg-[#050507]">
        <div className="max-w-[1380px] mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Left Large Spotlight: Custom Poster Builder */}
            <div className="lg:col-span-7 relative rounded-3xl overflow-hidden border border-[#FF1838]/25 bg-[#0E0E14] min-h-[420px] flex flex-col justify-end p-7 sm:p-10 group">
              <img
                src={BRAND_ASSETS.darkRoomGallery}
                alt="WALTIER Framed Anime Gallery Wall"
                className="absolute inset-0 w-full h-full object-cover opacity-55 group-hover:scale-105 transition-transform duration-700"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#050507] via-[#050507]/75 to-[#050507]/25" />

              <div className="relative z-10 max-w-xl">
                <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#FF1838]/15 border border-[#FF1838]/40 text-[#FF5368] text-[11px] font-bold uppercase tracking-[0.2em] mb-4">
                  <Wand2 className="w-3.5 h-3.5" />
                  <span>WALTIER BESPOKE STUDIO</span>
                </div>
                <h3 className="font-display font-extrabold text-3xl sm:text-4xl text-[#F5F3F3] leading-tight">
                  Print Your Own Art on <span className="text-[#FF1838]">300 GSM</span> Archival Stock
                </h3>
                <p className="text-sm sm:text-base text-[#B8B3B8] mt-3 leading-relaxed">
                  Upload any high-resolution anime wallpaper, manga spread, or digital illustration. Preview it live framed on an obsidian wall, crop with precision, and order A4 (₹179) or A3 (₹279).
                </p>

                <div className="flex flex-wrap items-center gap-3 mt-6">
                  <button
                    onClick={() => setCurrentView('custom-builder')}
                    className="glow-crimson inline-flex items-center gap-2 px-6 py-3 rounded-full bg-[#FF1838] hover:bg-[#FF2D4B] text-white text-sm font-semibold transition-all cursor-pointer"
                  >
                    <span>Launch Custom Builder</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                  <span className="text-xs text-[#A5A1A5] font-mono-num">
                    Starting at ₹179 · Matte / Glossy / Framed
                  </span>
                </div>
              </div>
            </div>

            {/* Right Column: Stacked Bundle Deals */}
            <div className="lg:col-span-5 flex flex-col gap-6">
              {/* Bundle Card 1 */}
              <div className="relative flex-1 rounded-3xl overflow-hidden border border-white/10 hover:border-[#FF1838]/45 bg-[#0E0E14] p-7 flex flex-col justify-between transition-all group">
                <div className="absolute right-0 top-0 bottom-0 w-1/2 opacity-35 group-hover:opacity-50 transition-opacity">
                  <img
                    src={BRAND_ASSETS.crimsonRonin}
                    alt="3-Poster Triptych Bundle"
                    className="w-full h-full object-cover"
                  />
                  <div className="absolute inset-0 bg-gradient-to-r from-[#0E0E14] via-[#0E0E14]/70 to-transparent" />
                </div>

                <div className="relative z-10 max-w-xs">
                  <span className="text-[10px] font-bold tracking-[0.2em] uppercase text-[#FF5368]">
                    MOST POPULAR VALUE
                  </span>
                  <h4 className="font-display font-extrabold text-2xl text-[#F5F3F3] mt-1.5">
                    3-Poster A3 Triptych Set
                  </h4>
                  <p className="text-xs sm:text-sm text-[#A5A1A5] mt-2 leading-relaxed">
                    Color-matched gallery sets engineered to fill desk and bedroom walls effortlessly.
                  </p>
                </div>

                <div className="relative z-10 flex items-center justify-between mt-6 pt-4 border-t border-white/10">
                  <div className="flex items-baseline gap-2">
                    <span className="font-mono-num text-2xl font-extrabold text-[#F5F3F3]">₹299</span>
                    <span className="font-mono-num text-xs text-[#A5A1A5] line-through">₹899</span>
                  </div>
                  <button
                    onClick={() => onSelectCategory('poster-bundles')}
                    className="inline-flex items-center gap-1.5 text-xs font-bold text-[#FF5368] hover:text-[#FF1838] uppercase tracking-wider cursor-pointer"
                  >
                    <span>Shop Bundles</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              {/* Bundle Card 2 */}
              <div className="relative flex-1 rounded-3xl overflow-hidden border border-white/10 hover:border-violet-400/45 bg-[#0E0E14] p-7 flex flex-col justify-between transition-all group">
                <div className="absolute right-0 top-0 bottom-0 w-1/2 opacity-35 group-hover:opacity-50 transition-opacity">
                  <img
                    src={BRAND_ASSETS.seinenInkBlade}
                    alt="5-Poster Collector Pack"
                    className="w-full h-full object-cover"
                  />
                  <div className="absolute inset-0 bg-gradient-to-r from-[#0E0E14] via-[#0E0E14]/70 to-transparent" />
                </div>

                <div className="relative z-10 max-w-xs">
                  <span className="text-[10px] font-bold tracking-[0.2em] uppercase text-violet-400">
                    COMPLETE ROOM MAKEOVER
                  </span>
                  <h4 className="font-display font-extrabold text-2xl text-[#F5F3F3] mt-1.5">
                    5-Poster Collector Vault
                  </h4>
                  <p className="text-xs sm:text-sm text-[#A5A1A5] mt-2 leading-relaxed">
                    Save over 65% with five archival A3 prints shipped together in a heavy spiral tube.
                  </p>
                </div>

                <div className="relative z-10 flex items-center justify-between mt-6 pt-4 border-t border-white/10">
                  <div className="flex items-baseline gap-2">
                    <span className="font-mono-num text-2xl font-extrabold text-[#F5F3F3]">₹449</span>
                    <span className="font-mono-num text-xs text-[#A5A1A5] line-through">₹1,495</span>
                  </div>
                  <button
                    onClick={() => onSelectCategory('poster-bundles')}
                    className="inline-flex items-center gap-1.5 text-xs font-bold text-violet-300 hover:text-white uppercase tracking-wider cursor-pointer"
                  >
                    <span>Explore 5-Pack</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ===================================================================== */}
      {/* 6. CRAFTSMANSHIP & GALLERY SETUPS                                     */}
      {/* ===================================================================== */}
      <section className="py-16 sm:py-24 bg-[#07070A] border-y border-white/[0.06]">
        <div className="max-w-[1380px] mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto mb-12">
            <span className="text-[11px] font-bold tracking-[0.22em] uppercase text-[#FF1838]">
              ENGINEERED FOR COLLECTORS
            </span>
            <h2 className="font-display font-extrabold text-3xl sm:text-4xl text-[#F5F3F3] mt-2">
              The WALTIER <span className="text-[#FF1838]">Standard</span>
            </h2>
            <p className="text-sm text-[#A5A1A5] mt-2">
              Every print passes a 4-point color & edge inspection before entering our signature crush-proof tubes.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-5 mb-14">
            {[
              {
                icon: Layers,
                title: '300 GSM Heavyweight Art Card',
                desc: 'Nearly twice as thick as typical wall posters—never ripples, curls, or tears under humidity.',
              },
              {
                icon: Frame,
                title: 'Museum Matte & Solid Framing',
                desc: 'Anti-glare UV finish preserves ink vibrancy for 10+ years, with optional matte black engineered wood frames.',
              },
              {
                icon: PackageCheck,
                title: 'Crush-Proof Tube + Express India',
                desc: 'Double-walled spiral mailer tubes with live Shiprocket tracking and instant damage replacement.',
              },
            ].map((item, idx) => {
              const Icon = item.icon;
              return (
                <div
                  key={idx}
                  className="p-7 rounded-2xl bg-[#0E0E14] border border-white/[0.07] hover:border-[#FF1838]/35 transition-colors"
                >
                  <div className="w-11 h-11 rounded-xl bg-[#FF1838]/12 border border-[#FF1838]/25 flex items-center justify-center mb-5">
                    <Icon className="w-5 h-5 text-[#FF1838]" />
                  </div>
                  <h3 className="font-display font-bold text-lg text-[#F5F3F3]">{item.title}</h3>
                  <p className="text-sm text-[#A5A1A5] mt-2 leading-relaxed">{item.desc}</p>
                </div>
              );
            })}
          </div>

          {/* Room Gallery Trio */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {ROOM_GALLERY.map((shot) => (
              <div
                key={shot.id}
                className="group relative h-[260px] rounded-2xl overflow-hidden border border-white/[0.08] bg-[#0E0E14]"
              >
                <img
                  src={shot.image}
                  alt={shot.title}
                  loading="lazy"
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#050507] via-[#050507]/30 to-transparent" />
                <div className="absolute bottom-4 left-4 right-4">
                  <p className="font-display font-bold text-base text-[#F5F3F3]">{shot.title}</p>
                  <p className="text-xs text-[#B5B0B5] mt-0.5">{shot.caption}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ===================================================================== */}
      {/* 7. VERIFIED COLLECTOR REVIEWS                                         */}
      {/* ===================================================================== */}
      <section className="py-16 sm:py-24 bg-[#050507]">
        <div className="max-w-[1380px] mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
            <div>
              <div className="flex items-center gap-2.5 mb-2">
                <span className="w-6 h-[2px] bg-[#FF1838] rounded-full" />
                <span className="text-[11px] font-bold tracking-[0.22em] uppercase text-[#FF1838]">
                  VERIFIED COLLECTORS
                </span>
              </div>
              <h2 className="font-display font-extrabold text-3xl sm:text-4xl text-[#F5F3F3]">
                Trusted Across <span className="text-[#FF1838]">10,000+ Walls</span>
              </h2>
            </div>

            <div className="inline-flex items-center gap-2.5 px-4 py-2 rounded-full bg-[#101016] border border-white/10">
              <div className="flex items-center gap-0.5">
                {[...Array(5)].map((_, i) => (
                  <Star key={i} className="w-3.5 h-3.5 text-[#FF5368] fill-[#FF5368]" />
                ))}
              </div>
              <span className="text-xs font-semibold text-[#F5F3F3]">4.9 / 5 Average Rating</span>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
            {SAMPLE_REVIEWS.map((review) => (
              <div
                key={review.id}
                className="p-6 rounded-2xl bg-[#0E0E14] border border-white/[0.07] hover:border-[#FF1838]/30 transition-colors flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between mb-4">
                    <div className="flex items-center gap-0.5">
                      {[...Array(review.rating)].map((_, idx) => (
                        <Star key={idx} className="w-3.5 h-3.5 text-[#FF5368] fill-[#FF5368]" />
                      ))}
                    </div>
                    <span className="text-[11px] text-[#A5A1A5]">{review.date}</span>
                  </div>
                  <p className="text-sm text-[#D6D2D6] leading-relaxed">"{review.comment}"</p>
                </div>

                <div className="mt-5 pt-4 border-t border-white/[0.07] flex items-center justify-between">
                  <div>
                    <p className="text-sm font-bold text-[#F5F3F3]">{review.customerName}</p>
                    <p className="text-[11px] text-[#A5A1A5] mt-0.5">{review.animeTitle}</p>
                  </div>
                  {review.verified && (
                    <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-emerald-400">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      Verified
                    </span>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
};
