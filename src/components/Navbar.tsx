import React, { useState, useEffect, useRef } from 'react';
import {
  Search,
  Heart,
  ShoppingCart,
  User,
  Menu,
  X,
  Home,
  ChevronDown,
  ShieldCheck,
  Sparkles,
  Layers,
  Frame,
  Sticker,
  Package,
  Wand2
} from 'lucide-react';
import { ProductCategory } from '../types';
import { BRAND_ASSETS } from '../data/mockData';

interface NavbarProps {
  currentView: string;
  setCurrentView: (view: string) => void;
  onSelectCategory: (cat: ProductCategory | 'all') => void;
  cartCount: number;
  wishlistCount: number;
  setIsCartOpen: (open: boolean) => void;
  setIsSearchOpen: (open: boolean) => void;
  setIsAuthOpen: (open: boolean) => void;
  user: any;
  isAuthReady?: boolean;
}

const COLLECTION_LINKS: { id: ProductCategory; label: string; desc: string; icon: React.ReactNode }[] = [
  { id: 'anime-posters', label: 'Anime Posters', desc: '300 GSM cinematic key visuals', icon: <Sparkles className="w-4 h-4 text-[#FF1838]" /> },
  { id: 'manga-art', label: 'Manga Art Panels', desc: 'High-contrast monochrome spreads', icon: <Layers className="w-4 h-4 text-violet-400" /> },
  { id: 'poster-bundles', label: 'Poster Bundles', desc: '3 & 5-pack gallery wall sets', icon: <Package className="w-4 h-4 text-indigo-400" /> },
  { id: 'framed-posters', label: 'Framed Art', desc: 'Ready-to-hang gallery frames', icon: <Frame className="w-4 h-4 text-zinc-300" /> },
  { id: 'stickers', label: 'Vinyl Stickers', desc: 'Waterproof die-cut decal packs', icon: <Sticker className="w-4 h-4 text-amber-400" /> },
  { id: 'custom-prints', label: 'Custom Prints', desc: 'Upload & frame your own art', icon: <Wand2 className="w-4 h-4 text-fuchsia-400" /> },
];

export const Navbar: React.FC<NavbarProps> = ({
  currentView,
  setCurrentView,
  onSelectCategory,
  cartCount,
  wishlistCount,
  setIsCartOpen,
  setIsSearchOpen,
  setIsAuthOpen,
  user,
  isAuthReady = true
}) => {
  const authUser = isAuthReady ? user : null;
  const [isScrolled, setIsScrolled] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [collectionsOpen, setCollectionsOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleScroll = () => setIsScrolled(window.scrollY > 18);
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setIsSearchOpen(true);
      }
    };
    const handleClickOutside = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setCollectionsOpen(false);
      }
    };
    window.addEventListener('scroll', handleScroll);
    window.addEventListener('keydown', handleKeyDown);
    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      window.removeEventListener('scroll', handleScroll);
      window.removeEventListener('keydown', handleKeyDown);
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [setIsSearchOpen]);

  const handleCollectionJump = (cat: ProductCategory) => {
    setCollectionsOpen(false);
    setMobileMenuOpen(false);
    if (cat === 'custom-prints') {
      setCurrentView('custom-builder');
    } else {
      onSelectCategory(cat);
    }
  };

  return (
    <header
      className={`sticky top-0 z-40 transition-all duration-300 ${
        isScrolled
          ? 'glass-nav border-b border-white/[0.08] shadow-[0_10px_40px_rgba(0,0,0,0.65)] py-2.5'
          : 'bg-[#050507]/85 backdrop-blur-md border-b border-white/[0.05] py-3.5'
      }`}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between gap-4">
          {/* Left: Mobile trigger + WALTIER Emblem & Wordmark */}
          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              aria-label="Toggle navigation menu"
              className="lg:hidden p-2 -ml-2 text-[#F5F3F3] hover:text-[#FF1838] transition cursor-pointer"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>

            <button
              type="button"
              onClick={() => setCurrentView('home')}
              className="flex items-center gap-3 group text-left cursor-pointer shrink-0"
            >
              <div className="relative w-10 h-10 rounded-full p-[1.5px] bg-gradient-to-br from-[#FF1838] via-[#FF5368]/60 to-[#2A1016] glow-crimson-subtle group-hover:scale-105 transition-transform">
                <div className="w-full h-full rounded-full overflow-hidden bg-[#09090C] flex items-center justify-center">
                  <img
                    src={BRAND_ASSETS.logo}
                    alt="WALTIER Emblem"
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover scale-110 invert hue-rotate-180 contrast-125 mix-blend-lighten"
                  />
                </div>
              </div>
              <div className="leading-none">
                <span className="font-display font-bold text-lg sm:text-xl tracking-[0.16em] text-[#F5F3F3] block">
                  WALTIER
                </span>
                <span className="text-[9px] tracking-[0.26em] text-[#FF1838] font-semibold uppercase block mt-0.5">
                  POSTER COMPANY
                </span>
              </div>
            </button>
          </div>

          {/* Center: Clean Horizontal Nav */}
          <nav className="hidden lg:flex items-center gap-1 xl:gap-2">
            <button
              type="button"
              onClick={() => setCurrentView('home')}
              className={`flex items-center gap-1.5 px-4 py-2 rounded-full text-[13px] font-medium transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                currentView === 'home'
                  ? 'bg-[#FF1838]/15 text-[#F5F3F3] border border-[#FF1838]/60 shadow-[0_0_20px_rgba(255,24,56,0.28)]'
                  : 'text-[#A5A1A5] hover:text-[#F5F3F3] border border-transparent'
              }`}
            >
              <Home className={`w-3.5 h-3.5 ${currentView === 'home' ? 'text-[#FF1838]' : ''}`} />
              <span>Home</span>
            </button>

            <button
              type="button"
              onClick={() => onSelectCategory('all')}
              className={`px-3.5 py-2 rounded-full text-[13px] font-medium transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                currentView === 'shop'
                  ? 'bg-[#FF1838]/15 text-[#F5F3F3] border border-[#FF1838]/60 shadow-[0_0_20px_rgba(255,24,56,0.28)]'
                  : 'text-[#A5A1A5] hover:text-[#F5F3F3] border border-transparent'
              }`}
            >
              Shop
            </button>

            {/* Collections Dropdown */}
            <div className="relative" ref={dropdownRef}>
              <button
                type="button"
                onClick={() => setCollectionsOpen(prev => !prev)}
                className={`flex items-center gap-1 px-3.5 py-2 rounded-full text-[13px] font-medium transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                  currentView === 'collections' || collectionsOpen
                    ? 'text-[#F5F3F3] bg-white/[0.05]'
                    : 'text-[#A5A1A5] hover:text-[#F5F3F3]'
                }`}
              >
                <span>Collections</span>
                <ChevronDown className={`w-3.5 h-3.5 transition-transform duration-200 ${collectionsOpen ? 'rotate-180 text-[#FF1838]' : ''}`} />
              </button>

              {collectionsOpen && (
                <div className="absolute left-0 mt-3 w-80 rounded-2xl glass-panel border border-white/[0.1] shadow-[0_24px_60px_rgba(0,0,0,0.85)] p-2.5 animate-fadeIn z-50">
                  <div className="grid grid-cols-1 gap-1">
                    {COLLECTION_LINKS.map(item => (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => handleCollectionJump(item.id)}
                        className="flex items-center gap-3 p-2.5 rounded-xl hover:bg-white/[0.06] text-left transition group cursor-pointer"
                      >
                        <div className="w-9 h-9 rounded-lg bg-[#14141B] border border-white/[0.07] flex items-center justify-center shrink-0 group-hover:border-[#FF1838]/40 transition">
                          {item.icon}
                        </div>
                        <div className="min-w-0">
                          <p className="text-xs font-semibold text-[#F5F3F3] group-hover:text-[#FF1838] transition">
                            {item.label}
                          </p>
                          <p className="text-[11px] text-[#A5A1A5] truncate">{item.desc}</p>
                        </div>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={() => setCurrentView('custom-builder')}
              className={`px-3.5 py-2 rounded-full text-[13px] font-medium transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                currentView === 'custom-builder'
                  ? 'bg-[#FF1838]/15 text-[#F5F3F3] border border-[#FF1838]/60 shadow-[0_0_20px_rgba(255,24,56,0.28)]'
                  : 'text-[#A5A1A5] hover:text-[#F5F3F3] border border-transparent'
              }`}
            >
              Custom Builder
            </button>

            <button
              type="button"
              onClick={() => setCurrentView('track')}
              className={`px-3.5 py-2 rounded-full text-[13px] font-medium transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                currentView === 'track'
                  ? 'bg-[#FF1838]/15 text-[#F5F3F3] border border-[#FF1838]/60 shadow-[0_0_20px_rgba(255,24,56,0.28)]'
                  : 'text-[#A5A1A5] hover:text-[#F5F3F3] border border-transparent'
              }`}
            >
              Track Order
            </button>

            <button
              type="button"
              onClick={() => setCurrentView('about')}
              className={`px-3.5 py-2 rounded-full text-[13px] font-medium transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                currentView === 'about'
                  ? 'bg-[#FF1838]/15 text-[#F5F3F3] border border-[#FF1838]/60 shadow-[0_0_20px_rgba(255,24,56,0.28)]'
                  : 'text-[#A5A1A5] hover:text-[#F5F3F3] border border-transparent'
              }`}
            >
              About
            </button>
          </nav>

          {/* Right: Search Input + Utility Icons */}
          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            <button
              type="button"
              onClick={() => setIsSearchOpen(true)}
              className="hidden md:flex items-center justify-between gap-4 bg-[#101015] hover:bg-[#15151D] border border-white/[0.09] hover:border-[#FF1838]/40 rounded-full px-3.5 py-2 text-xs text-[#A5A1A5] transition w-44 xl:w-52 cursor-pointer"
            >
              <span className="flex items-center gap-2 truncate">
                <Search className="w-3.5 h-3.5 text-[#A5A1A5] shrink-0" />
                <span>Search posters...</span>
              </span>
              <kbd className="font-mono-num text-[10px] text-[#A5A1A5] bg-white/[0.06] px-1.5 py-0.5 rounded shrink-0">
                ⌘K
              </kbd>
            </button>

            <button
              type="button"
              onClick={() => setIsSearchOpen(true)}
              aria-label="Search posters"
              className="md:hidden p-2 text-[#A5A1A5] hover:text-[#F5F3F3] rounded-full hover:bg-white/[0.06] transition cursor-pointer"
            >
              <Search className="w-5 h-5" />
            </button>

            <button
              type="button"
              onClick={() => setCurrentView('wishlist')}
              aria-label="Wishlist"
              className="relative p-2 text-[#F5F3F3]/85 hover:text-[#F5F3F3] rounded-full hover:bg-white/[0.06] transition cursor-pointer"
            >
              <Heart className="w-5 h-5" />
              {wishlistCount > 0 && (
                <span className="absolute top-0.5 right-0.5 bg-[#FF1838] text-white text-[10px] min-w-[17px] h-[17px] px-1 rounded-full flex items-center justify-center font-bold font-mono-num shadow-[0_0_10px_rgba(255,24,56,0.7)]">
                  {wishlistCount}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => setIsCartOpen(true)}
              aria-label="Shopping Cart"
              className="relative p-2 text-[#F5F3F3]/85 hover:text-[#F5F3F3] rounded-full hover:bg-white/[0.06] transition cursor-pointer"
            >
              <ShoppingCart className="w-5 h-5" />
              {cartCount > 0 && (
                <span className="absolute top-0.5 right-0.5 bg-[#FF1838] text-white text-[10px] min-w-[17px] h-[17px] px-1 rounded-full flex items-center justify-center font-bold font-mono-num shadow-[0_0_10px_rgba(255,24,56,0.7)]">
                  {cartCount}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => (authUser ? setCurrentView('account') : setIsAuthOpen(true))}
              aria-label="Account"
              className="hidden sm:flex items-center gap-1.5 p-2 text-[#F5F3F3]/85 hover:text-[#F5F3F3] rounded-full hover:bg-white/[0.06] transition cursor-pointer"
            >
              <User className="w-5 h-5" />
              {authUser && (
                <span className="hidden xl:inline text-xs font-medium text-[#F5F3F3] max-w-[72px] truncate">
                  {authUser.name.split(' ')[0]}
                </span>
              )}
            </button>

            {authUser?.role === 'admin' && (
              <button
                type="button"
                onClick={() => setCurrentView('admin')}
                className="hidden sm:inline-flex items-center gap-1 bg-[#FF1838]/15 text-[#FF5368] border border-[#FF1838]/40 text-xs px-3 py-1.5 rounded-full font-semibold hover:bg-[#FF1838] hover:text-white transition cursor-pointer"
              >
                <ShieldCheck className="w-3.5 h-3.5" />
                <span>Admin</span>
              </button>
            )}
          </div>
        </div>

        {/* Mobile / Tablet Navigation Drawer */}
        {mobileMenuOpen && (
          <div className="lg:hidden mt-3 pt-4 pb-3 border-t border-white/[0.08] space-y-2 animate-fadeIn">
            {[
              { name: 'Home', id: 'home' },
              { name: 'Shop All Posters', id: 'shop' },
              { name: 'Custom Poster Builder', id: 'custom-builder' },
              { name: 'Track Order', id: 'track' },
              { name: 'About WALTIER', id: 'about' },
            ].map(item => (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  if (item.id === 'shop') onSelectCategory('all');
                  else setCurrentView(item.id);
                  setMobileMenuOpen(false);
                }}
                className={`w-full text-left px-4 py-3 rounded-xl text-sm font-medium transition cursor-pointer ${
                  currentView === item.id
                    ? 'bg-[#FF1838]/15 text-[#F5F3F3] border border-[#FF1838]/40'
                    : 'text-[#A5A1A5] hover:text-[#F5F3F3] hover:bg-white/[0.04]'
                }`}
              >
                {item.name}
              </button>
            ))}

            <div className="pt-2 border-t border-white/[0.06]">
              <p className="px-4 py-1 text-[11px] uppercase tracking-widest text-[#A5A1A5]">Collections</p>
              <div className="grid grid-cols-2 gap-2 px-1 pt-1">
                {COLLECTION_LINKS.map(cat => (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => handleCollectionJump(cat.id)}
                    className="flex items-center gap-2 p-2.5 rounded-xl bg-[#101015] border border-white/[0.06] text-xs font-medium text-[#F5F3F3] text-left cursor-pointer"
                  >
                    {cat.icon}
                    <span className="truncate">{cat.label}</span>
                  </button>
                ))}
              </div>
            </div>

            <div className="pt-2 flex gap-2">
              <button
                type="button"
                onClick={() => {
                  if (authUser) setCurrentView('account');
                  else setIsAuthOpen(true);
                  setMobileMenuOpen(false);
                }}
                className="flex-1 flex items-center justify-center gap-2 py-3 rounded-xl bg-[#14141B] border border-white/[0.08] text-sm font-medium text-[#F5F3F3] cursor-pointer"
              >
                <User className="w-4 h-4 text-[#FF1838]" />
                <span>{authUser ? authUser.name : 'Sign In / Register'}</span>
              </button>
              {authUser?.role === 'admin' && (
                <button
                  type="button"
                  onClick={() => {
                    setCurrentView('admin');
                    setMobileMenuOpen(false);
                  }}
                  className="px-4 py-3 rounded-xl bg-[#FF1838] text-white text-sm font-semibold cursor-pointer"
                >
                  Admin
                </button>
              )}
            </div>
          </div>
        )}
      </div>
    </header>
  );
};
