import React, { useState } from 'react';
import { Product } from '../types';
import { Heart, Star, ShoppingBag, Eye, Check } from 'lucide-react';

interface ProductCardProps {
  product: Product;
  onSelectProduct: (product: Product) => void;
  onAddToCart: (product: Product, size: 'A4' | 'A3' | 'A3+', finish: string, frame?: string) => void;
  onToggleWishlist: (productId: string) => void;
  isWishlisted: boolean;
}

export const ProductCard: React.FC<ProductCardProps> = ({
  product,
  onSelectProduct,
  onAddToCart,
  onToggleWishlist,
  isWishlisted
}) => {
  const [hovered, setHovered] = useState(false);
  const [justAdded, setJustAdded] = useState(false);
  const [imgError, setImgError] = useState(false);

  const discountPercent =
    product.originalPrice > product.price
      ? Math.round(((product.originalPrice - product.price) / product.originalPrice) * 100)
      : 0;

  const activeImage =
    hovered && product.images.length > 1 ? product.images[1] : product.images[0];

  const defaultSize = product.sizes.find(s => s.name === 'A3')?.name || product.sizes[0]?.name || 'A3';

  const handleQuickAdd = (e: React.MouseEvent) => {
    e.stopPropagation();
    onAddToCart(product, defaultSize, product.finishes[0]?.name || 'Museum Matte Laminate');
    setJustAdded(true);
    setTimeout(() => setJustAdded(false), 1400);
  };

  return (
    <article
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      className="group relative bg-[#0E0E13] rounded-2xl border border-white/[0.08] hover:border-[#FF1838]/55 overflow-hidden transition-all duration-300 flex flex-col hover:-translate-y-1 hover:shadow-[0_18px_40px_rgba(0,0,0,0.6),0_0_24px_rgba(255,24,56,0.12)]"
    >
      {/* Artwork Stage */}
      <div
        onClick={() => onSelectProduct(product)}
        className="relative aspect-[3/4] overflow-hidden bg-[#14141B] cursor-pointer"
      >
        {!imgError ? (
          <img
            src={activeImage}
            alt={product.name}
            referrerPolicy="no-referrer"
            loading="lazy"
            onError={() => setImgError(true)}
            className="w-full h-full object-cover object-center transition-transform duration-700 ease-out group-hover:scale-105"
          />
        ) : (
          <div className="w-full h-full bg-gradient-to-br from-[#1A1016] to-[#0B0B10] flex flex-col items-center justify-center p-6 text-center">
            <span className="font-display font-bold text-lg tracking-widest text-[#FF1838]">WALTIER</span>
            <span className="text-xs text-[#A5A1A5] mt-2">{product.name}</span>
          </div>
        )}

        {/* Top-left clean discount indicator */}
        {discountPercent > 0 && (
          <span className="absolute top-3 left-3 bg-[#FF1838] text-white text-[10px] font-bold font-mono-num px-2.5 py-1 rounded-md shadow-md tracking-wider">
            -{discountPercent}%
          </span>
        )}

        {/* Wishlist toggle */}
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onToggleWishlist(product.id);
          }}
          aria-label={isWishlisted ? 'Remove from wishlist' : 'Add to wishlist'}
          className={`absolute top-3 right-3 w-9 h-9 rounded-full flex items-center justify-center transition-all cursor-pointer ${
            isWishlisted
              ? 'bg-[#FF1838] text-white shadow-[0_0_14px_rgba(255,24,56,0.6)]'
              : 'bg-[#050507]/75 backdrop-blur-md text-[#F5F3F3]/80 hover:text-white border border-white/[0.12]'
          }`}
        >
          <Heart className={`w-4 h-4 ${isWishlisted ? 'fill-current' : ''}`} />
        </button>

        {/* Bottom quick-view bar on hover */}
        <div className="absolute inset-x-0 bottom-0 p-3 bg-gradient-to-t from-[#050507]/90 via-[#050507]/45 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex justify-center">
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onSelectProduct(product);
            }}
            className="bg-[#101015]/90 backdrop-blur-md text-[#F5F3F3] border border-white/[0.14] hover:border-[#FF1838]/60 text-xs font-semibold px-4 py-2 rounded-full flex items-center gap-1.5 transition cursor-pointer"
          >
            <Eye className="w-3.5 h-3.5 text-[#FF1838]" />
            <span>Quick View</span>
          </button>
        </div>
      </div>

      {/* Product Meta & Pricing */}
      <div className="p-4 flex flex-col flex-grow justify-between gap-4">
        <div className="space-y-1.5">
          <div className="flex items-center justify-between text-[11px] text-[#A5A1A5]">
            <span className="text-[#FF5368] font-medium tracking-wide truncate">{product.anime}</span>
            <span className="flex items-center gap-1 shrink-0 font-mono-num">
              <Star className="w-3 h-3 fill-amber-400 text-amber-400" />
              <span className="text-[#F5F3F3] font-medium">{product.rating.toFixed(1)}</span>
              <span>({product.reviewsCount})</span>
            </span>
          </div>

          <h3
            onClick={() => onSelectProduct(product)}
            className="font-display font-semibold text-[15px] text-[#F5F3F3] leading-snug line-clamp-2 group-hover:text-white hover:text-[#FF5368] cursor-pointer transition"
          >
            {product.name}
          </h3>
        </div>

        <div className="pt-3 border-t border-white/[0.06] flex items-center justify-between gap-2">
          <div>
            <div className="flex items-baseline gap-2 font-mono-num">
              <span className="font-bold text-base text-[#F5F3F3]">₹{product.price}</span>
              {product.originalPrice > product.price && (
                <span className="text-xs text-[#A5A1A5]/70 line-through">₹{product.originalPrice}</span>
              )}
            </div>
            <span className="text-[11px] text-[#A5A1A5] block">
              {product.sizes.map(s => s.name).join(' · ')}
            </span>
          </div>

          <button
            type="button"
            onClick={handleQuickAdd}
            title={`Quick add (${defaultSize}) to cart`}
            className={`px-3 py-2.5 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-all cursor-pointer shrink-0 ${
              justAdded
                ? 'bg-emerald-500 text-white shadow-[0_0_16px_rgba(16,185,129,0.5)]'
                : 'bg-[#171720] hover:bg-[#FF1838] text-[#F5F3F3] border border-white/[0.08] hover:border-[#FF1838]'
            }`}
          >
            {justAdded ? <Check className="w-4 h-4" /> : <ShoppingBag className="w-4 h-4" />}
            <span className="hidden sm:inline">{justAdded ? 'Added' : 'Add'}</span>
          </button>
        </div>
      </div>
    </article>
  );
};
