import React, { useState } from 'react';
import { Product } from '../types';
import { Search, X, Star, ArrowRight } from 'lucide-react';

interface SearchModalProps {
  isOpen: boolean;
  onClose: () => void;
  products: Product[];
  onSelectProduct: (product: Product) => void;
}

const SUGGESTED_TAGS = [
  'Crimson Ronin',
  'Blood Moon',
  'Seinen',
  'Void Chronicles',
  'Sakura',
  'Bundle',
  'Framed',
  'Stickers',
];

export const SearchModal: React.FC<SearchModalProps> = ({
  isOpen,
  onClose,
  products,
  onSelectProduct,
}) => {
  const [query, setQuery] = useState('');

  if (!isOpen) return null;

  const q = query.trim().toLowerCase();
  const filtered =
    q === ''
      ? []
      : products.filter(
          (p) =>
            p.name.toLowerCase().includes(q) ||
            p.anime.toLowerCase().includes(q) ||
            p.category.toLowerCase().includes(q) ||
            p.tags.some((t) => t.toLowerCase().includes(q))
        );

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto px-4 pt-16 pb-20 sm:px-6">
      <div className="fixed inset-0 bg-black/80 backdrop-blur-md" onClick={onClose} />

      <div className="relative max-w-2xl mx-auto bg-[#0D0D13] border border-white/12 rounded-2xl shadow-[0_30px_90px_rgba(0,0,0,0.9)] overflow-hidden z-10 animate-scaleUp">
        {/* Input */}
        <div className="p-4 border-b border-white/[0.08] flex items-center gap-3 bg-[#12121A]">
          <Search className="w-5 h-5 text-[#FF1838] shrink-0" />
          <input
            type="text"
            placeholder="Search WALTIER posters, manga panels, bundles..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            autoFocus
            className="w-full bg-transparent text-[#F5F3F3] placeholder:text-[#A5A1A5]/70 text-sm focus:outline-none"
          />
          <button
            type="button"
            onClick={onClose}
            aria-label="Close search"
            className="w-8 h-8 rounded-full bg-[#09090E] border border-white/10 flex items-center justify-center text-[#A5A1A5] hover:text-white transition cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Results */}
        <div className="max-h-[60vh] overflow-y-auto p-4 space-y-2.5">
          {q === '' ? (
            <div className="text-center py-10 text-[#A5A1A5] space-y-3">
              <p className="text-sm">Explore {products.length} collector prints, manga panels &amp; framed editions</p>
              <div className="flex flex-wrap justify-center gap-2 pt-1">
                {SUGGESTED_TAGS.map((tag) => (
                  <button
                    key={tag}
                    type="button"
                    onClick={() => setQuery(tag)}
                    className="text-xs bg-[#14141D] border border-white/10 hover:border-[#FF1838] px-3.5 py-1.5 rounded-full text-[#F5F3F3] transition cursor-pointer"
                  >
                    {tag}
                  </button>
                ))}
              </div>
            </div>
          ) : filtered.length === 0 ? (
            <div className="text-center py-12 text-[#A5A1A5]">
              <p className="text-sm text-[#F5F3F3]">No editions found for "{query}"</p>
              <p className="text-xs mt-1">Try searching for Ronin, Seinen, Torii, Framed, or Bundle.</p>
            </div>
          ) : (
            filtered.map((product) => (
              <div
                key={product.id}
                onClick={() => {
                  onSelectProduct(product);
                  onClose();
                }}
                className="flex items-center gap-4 p-3 bg-[#12121B] hover:bg-[#191926] rounded-xl border border-white/[0.07] hover:border-[#FF1838]/40 cursor-pointer transition group"
              >
                <img
                  src={product.images[0]}
                  alt={product.name}
                  className="w-14 h-16 object-cover rounded-lg bg-[#08080C]"
                />
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 text-[10px] text-[#FF5368] font-bold uppercase tracking-wider">
                    <span>{product.anime}</span>
                    <span>·</span>
                    <span>{product.category.replace('-', ' ')}</span>
                  </div>
                  <h4 className="font-display font-semibold text-sm text-[#F5F3F3] group-hover:text-white truncate mt-0.5">
                    {product.name}
                  </h4>
                  <div className="flex items-center gap-3 text-xs mt-1">
                    <span className="font-mono-num font-bold text-[#F5F3F3]">₹{product.price}</span>
                    <div className="flex items-center gap-1 text-amber-400 text-[11px]">
                      <Star className="w-3 h-3 fill-current" />
                      <span className="font-mono-num">{product.rating.toFixed(1)}</span>
                    </div>
                  </div>
                </div>
                <ArrowRight className="w-4 h-4 text-[#A5A1A5] group-hover:text-[#FF1838] group-hover:translate-x-1 transition" />
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
};
