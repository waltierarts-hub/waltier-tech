import React from 'react';
import { Product } from '../types';
import { ProductCard } from '../components/ProductCard';
import { Heart } from 'lucide-react';

interface WishlistViewProps {
  products: Product[];
  wishlist: string[];
  onSelectProduct: (product: Product) => void;
  onAddToCart: (product: Product, size: 'A4' | 'A3' | 'A3+', finish: string, frame?: string, qty?: number) => void;
  onToggleWishlist: (productId: string) => void;
  setCurrentView: (view: string) => void;
}

export const WishlistView: React.FC<WishlistViewProps> = ({
  products,
  wishlist,
  onSelectProduct,
  onAddToCart,
  onToggleWishlist,
  setCurrentView,
}) => {
  const wishlistedProducts = products.filter((p) => wishlist.includes(p.id));

  return (
    <div className="bg-[#050507] min-h-screen">
      <div className="max-w-[1380px] mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-8">
        <div className="border-b border-white/[0.08] pb-6">
          <span className="text-[11px] font-bold tracking-[0.22em] text-[#FF1838] uppercase">
            SAVED ARCHIVE
          </span>
          <h1 className="font-display font-extrabold text-3xl sm:text-4xl text-[#F5F3F3] mt-1">
            My Wishlist ({wishlistedProducts.length})
          </h1>
        </div>

        {wishlistedProducts.length === 0 ? (
          <div className="text-center py-24 space-y-4 bg-[#0E0E14] rounded-3xl border border-white/[0.08]">
            <div className="w-16 h-16 rounded-full bg-[#151520] border border-white/10 flex items-center justify-center mx-auto text-[#FF5368]">
              <Heart className="w-7 h-7" />
            </div>
            <h3 className="font-display font-bold text-xl text-[#F5F3F3]">Your wishlist is empty</h3>
            <p className="text-xs sm:text-sm text-[#A5A1A5] max-w-sm mx-auto">
              Save your favorite WALTIER anime posters, monochrome manga panels, and framed pieces here.
            </p>
            <button
              type="button"
              onClick={() => setCurrentView('shop')}
              className="glow-crimson bg-[#FF1838] hover:bg-[#E01130] text-white text-xs font-semibold px-7 py-3 rounded-full transition cursor-pointer"
            >
              Explore Shop
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 sm:gap-6">
            {wishlistedProducts.map((product) => (
              <ProductCard
                key={product.id}
                product={product}
                onSelectProduct={onSelectProduct}
                onAddToCart={onAddToCart}
                onToggleWishlist={onToggleWishlist}
                isWishlisted={true}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
