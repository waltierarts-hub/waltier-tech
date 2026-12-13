import React, { useState, useMemo } from 'react';
import { Product, ProductCategory } from '../types';
import { ProductCard } from '../components/ProductCard';
import { Search, SlidersHorizontal, X, Sparkles } from 'lucide-react';

interface ShopViewProps {
  products: Product[];
  selectedCategory: ProductCategory | 'all';
  onSelectCategory: (cat: ProductCategory | 'all') => void;
  onSelectProduct: (product: Product) => void;
  onAddToCart: (product: Product, size: 'A4' | 'A3' | 'A3+', finish: string, frame?: string, qty?: number) => void;
  onToggleWishlist: (productId: string) => void;
  wishlist: string[];
}

const CATEGORIES: { id: ProductCategory | 'all'; name: string }[] = [
  { id: 'all', name: 'All Editions' },
  { id: 'anime-posters', name: 'Anime Posters' },
  { id: 'manga-art', name: 'Manga Art Panels' },
  { id: 'poster-bundles', name: 'Poster Bundles' },
  { id: 'framed-posters', name: 'Framed Art' },
  { id: 'stickers', name: 'Vinyl Stickers' },
  { id: 'custom-prints', name: 'Custom Prints' },
];

const SIZE_FILTERS: ('all' | 'A4' | 'A3' | 'A3+')[] = ['all', 'A4', 'A3', 'A3+'];

const PRICE_FILTERS = [
  { id: 'all', label: 'Any Price' },
  { id: 'under-200', label: 'Under ₹200' },
  { id: '200-499', label: '₹200 – ₹499' },
  { id: '500-plus', label: '₹500+' },
] as const;

export const ShopView: React.FC<ShopViewProps> = ({
  products,
  selectedCategory,
  onSelectCategory,
  onSelectProduct,
  onAddToCart,
  onToggleWishlist,
  wishlist,
}) => {
  const [selectedSeries, setSelectedSeries] = useState<string>('all');
  const [selectedSize, setSelectedSize] = useState<'all' | 'A4' | 'A3' | 'A3+'>('all');
  const [priceRange, setPriceRange] = useState<'all' | 'under-200' | '200-499' | '500-plus'>('all');
  const [sortBy, setSortBy] = useState<'featured' | 'price-low' | 'price-high' | 'rating'>('featured');
  const [searchQuery, setSearchQuery] = useState('');

  const seriesList = useMemo(() => {
    const unique = Array.from(new Set(products.map((p) => p.anime)));
    return ['all', ...unique];
  }, [products]);

  const filtered = useMemo(() => {
    const result = products.filter((p) => {
      const matchesCat = selectedCategory === 'all' || p.category === selectedCategory;
      const matchesSeries = selectedSeries === 'all' || p.anime === selectedSeries;
      const matchesSize = selectedSize === 'all' || p.sizes.some((s) => s.name === selectedSize);
      const matchesPrice =
        priceRange === 'all' ||
        (priceRange === 'under-200' && p.price < 200) ||
        (priceRange === '200-499' && p.price >= 200 && p.price <= 499) ||
        (priceRange === '500-plus' && p.price >= 500);
      const q = searchQuery.trim().toLowerCase();
      const matchesSearch =
        !q ||
        p.name.toLowerCase().includes(q) ||
        p.anime.toLowerCase().includes(q) ||
        p.tags.some((t) => t.toLowerCase().includes(q));
      return matchesCat && matchesSeries && matchesSize && matchesPrice && matchesSearch;
    });

    if (sortBy === 'price-low') return [...result].sort((a, b) => a.price - b.price);
    if (sortBy === 'price-high') return [...result].sort((a, b) => b.price - a.price);
    if (sortBy === 'rating') return [...result].sort((a, b) => b.rating - a.rating);
    return result;
  }, [products, selectedCategory, selectedSeries, selectedSize, priceRange, searchQuery, sortBy]);

  const hasActiveFilters =
    selectedCategory !== 'all' ||
    selectedSeries !== 'all' ||
    selectedSize !== 'all' ||
    priceRange !== 'all' ||
    searchQuery.trim() !== '';

  const resetAll = () => {
    onSelectCategory('all');
    setSelectedSeries('all');
    setSelectedSize('all');
    setPriceRange('all');
    setSearchQuery('');
  };

  return (
    <div className="bg-[#050507] min-h-screen">
      <div className="max-w-[1380px] mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-8">
        {/* Page Header */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 border-b border-white/[0.08] pb-7">
          <div>
            <div className="flex items-center gap-2 mb-2">
              <span className="w-6 h-[2px] bg-[#FF1838] rounded-full" />
              <span className="text-[11px] font-bold tracking-[0.22em] text-[#FF1838] uppercase">
                WALTIER CATALOG
              </span>
            </div>
            <h1 className="font-display font-extrabold text-3xl sm:text-4xl text-[#F5F3F3]">
              {selectedCategory === 'all'
                ? 'All Wall Art Editions'
                : CATEGORIES.find((c) => c.id === selectedCategory)?.name}
            </h1>
            <p className="text-xs sm:text-sm text-[#A5A1A5] mt-1.5">
              Showing <span className="text-[#F5F3F3] font-mono-num font-semibold">{filtered.length}</span> museum-grade 300 GSM archival pieces
            </p>
          </div>

          {/* Search & Sort Controls */}
          <div className="flex flex-wrap items-center gap-3">
            <div className="relative flex-1 sm:flex-none sm:w-64">
              <input
                type="text"
                placeholder="Search title, tag, series..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full bg-[#0E0E14] border border-white/10 focus:border-[#FF1838] rounded-xl pl-9 pr-8 py-2.5 text-xs text-[#F5F3F3] placeholder:text-[#A5A1A5]/70 focus:outline-none transition"
              />
              <Search className="absolute left-3 top-2.5 w-4 h-4 text-[#A5A1A5]" />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  className="absolute right-2.5 top-2.5 text-[#A5A1A5] hover:text-white cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>

            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as any)}
              className="bg-[#0E0E14] border border-white/10 focus:border-[#FF1838] rounded-xl px-4 py-2.5 text-xs text-[#F5F3F3] focus:outline-none cursor-pointer"
            >
              <option value="featured">Sort: Featured</option>
              <option value="price-low">Price: Low to High</option>
              <option value="price-high">Price: High to Low</option>
              <option value="rating">Highest Rated</option>
            </select>
          </div>
        </div>

        {/* Category Tabs */}
        <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-none">
          {CATEGORIES.map((cat) => {
            const active = selectedCategory === cat.id;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => onSelectCategory(cat.id)}
                className={`px-4 py-2.5 rounded-full text-xs font-semibold whitespace-nowrap transition cursor-pointer ${
                  active
                    ? 'bg-[#FF1838] text-white shadow-[0_0_20px_-4px_rgba(255,24,56,0.7)]'
                    : 'bg-[#0E0E14] hover:bg-[#161620] text-[#A5A1A5] hover:text-[#F5F3F3] border border-white/[0.08]'
                }`}
              >
                {cat.name}
              </button>
            );
          })}
        </div>

        {/* Filter Bar: Series, Size, Price */}
        <div className="rounded-2xl bg-[#0B0B10] border border-white/[0.07] p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 text-[11px] uppercase tracking-wider font-bold text-[#A5A1A5] mr-1">
              <SlidersHorizontal className="w-3.5 h-3.5 text-[#FF1838]" />
              Series:
            </span>
            {seriesList.map((series) => (
              <button
                key={series}
                type="button"
                onClick={() => setSelectedSeries(series)}
                className={`px-3 py-1.5 rounded-lg text-xs transition cursor-pointer ${
                  selectedSeries === series
                    ? 'bg-[#FF1838]/15 text-[#F5F3F3] border border-[#FF1838]/55 font-semibold'
                    : 'bg-[#12121A] text-[#A5A1A5] hover:text-[#F5F3F3] border border-white/[0.06]'
                }`}
              >
                {series === 'all' ? 'All Series' : series}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-3 pt-3 lg:pt-0 border-t lg:border-t-0 border-white/[0.06]">
            {/* Size Filter */}
            <div className="flex items-center gap-1.5">
              <span className="text-[11px] uppercase tracking-wider text-[#A5A1A5] font-semibold">Size:</span>
              {SIZE_FILTERS.map((sz) => (
                <button
                  key={sz}
                  type="button"
                  onClick={() => setSelectedSize(sz)}
                  className={`px-2.5 py-1 rounded-md text-[11px] font-mono-num font-semibold transition cursor-pointer ${
                    selectedSize === sz
                      ? 'bg-[#FF1838] text-white'
                      : 'bg-[#14141D] text-[#A5A1A5] hover:text-white border border-white/[0.06]'
                  }`}
                >
                  {sz === 'all' ? 'All' : sz}
                </button>
              ))}
            </div>

            {/* Price Filter */}
            <div className="flex items-center gap-1.5">
              <span className="text-[11px] uppercase tracking-wider text-[#A5A1A5] font-semibold">Price:</span>
              {PRICE_FILTERS.map((pf) => (
                <button
                  key={pf.id}
                  type="button"
                  onClick={() => setPriceRange(pf.id)}
                  className={`px-2.5 py-1 rounded-md text-[11px] font-medium transition cursor-pointer ${
                    priceRange === pf.id
                      ? 'bg-[#FF1838] text-white font-semibold'
                      : 'bg-[#14141D] text-[#A5A1A5] hover:text-white border border-white/[0.06]'
                  }`}
                >
                  {pf.label}
                </button>
              ))}
            </div>

            {hasActiveFilters && (
              <button
                type="button"
                onClick={resetAll}
                className="text-xs font-semibold text-[#FF5368] hover:text-[#FF1838] underline underline-offset-4 cursor-pointer ml-auto lg:ml-1"
              >
                Clear All
              </button>
            )}
          </div>
        </div>

        {/* Product Grid */}
        {filtered.length === 0 ? (
          <div className="text-center py-24 space-y-4 bg-[#0B0B10] rounded-3xl border border-white/[0.07]">
            <Sparkles className="w-10 h-10 text-[#FF1838] mx-auto opacity-80" />
            <h3 className="font-display font-bold text-xl text-[#F5F3F3]">No matching prints found</h3>
            <p className="text-xs sm:text-sm text-[#A5A1A5] max-w-md mx-auto">
              Try clearing one of your size, price, or series filters to explore our full collector archive.
            </p>
            <button
              type="button"
              onClick={resetAll}
              className="glow-crimson bg-[#FF1838] hover:bg-[#E01130] text-white text-xs font-semibold px-6 py-3 rounded-full transition cursor-pointer"
            >
              Reset All Filters
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 sm:gap-6">
            {filtered.map((product) => (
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
        )}
      </div>
    </div>
  );
};
