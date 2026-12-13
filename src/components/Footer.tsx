import React, { useState } from 'react';
import { ShieldCheck, Truck, RefreshCw, Lock, Instagram, Twitter, Youtube, ArrowRight, Check } from 'lucide-react';
import { BRAND_ASSETS } from '../data/mockData';
import { ProductCategory } from '../types';
import { apiNewsletterSubscribe } from '../lib/api';

interface FooterProps {
  setCurrentView: (view: string) => void;
  onSelectCategory?: (cat: ProductCategory | 'all') => void;
}

export const Footer: React.FC<FooterProps> = ({ setCurrentView, onSelectCategory }) => {
  const [email, setEmail] = useState('');
  const [subscribed, setSubscribed] = useState(false);

  const handleSubscribe = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim()) return;
    try {
      await apiNewsletterSubscribe(email.trim());
      setSubscribed(true);
    } catch {
      // gracefully show confirmation anyway
      setSubscribed(true);
    }
    setEmail('');
  };

  const goCategory = (cat: ProductCategory) => {
    if (cat === 'custom-prints') {
      setCurrentView('custom-builder');
    } else if (onSelectCategory) {
      onSelectCategory(cat);
    } else {
      setCurrentView('shop');
    }
  };

  return (
    <footer className="bg-[#040406] text-[#A5A1A5] pt-16 pb-10 border-t border-white/[0.07]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Newsletter Band */}
        <div className="rounded-2xl bg-gradient-to-r from-[#140B10] via-[#0E0E14] to-[#0A0A0E] border border-[#FF1838]/20 p-6 sm:p-10 mb-14 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="space-y-2 max-w-xl">
            <span className="text-[11px] font-semibold tracking-[0.22em] text-[#FF1838] uppercase">
              Collector Dispatch
            </span>
            <h3 className="font-display font-bold text-2xl sm:text-3xl text-[#F5F3F3]">
              Unlock Early Drops &amp; 10% Off Your First Order
            </h3>
            <p className="text-sm text-[#A5A1A5]">
              Receive limited-run manga ink releases, collector bundle drops, and exclusive WALTIER studio offers.
            </p>
          </div>

          {subscribed ? (
            <div className="flex items-center gap-3 bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 px-5 py-3.5 rounded-xl text-sm font-medium shrink-0">
              <Check className="w-5 h-5" />
              <span>Welcome to WALTIER! Apply code <strong>WALTIER10</strong> at checkout.</span>
            </div>
          ) : (
            <form onSubmit={handleSubscribe} className="flex flex-col sm:flex-row gap-3 w-full lg:w-auto lg:min-w-[400px]">
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Enter your email address"
                className="flex-1 bg-[#08080C] border border-white/[0.12] focus:border-[#FF1838] rounded-xl px-4 py-3 text-sm text-[#F5F3F3] placeholder:text-[#A5A1A5]/70 focus:outline-none"
              />
              <button
                type="submit"
                className="bg-[#FF1838] hover:bg-[#E01130] text-white font-display font-semibold text-sm px-6 py-3 rounded-xl glow-crimson flex items-center justify-center gap-2 transition whitespace-nowrap cursor-pointer"
              >
                <span>Join Drop List</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </form>
          )}
        </div>

        {/* Service Guarantees */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 pb-14 border-b border-white/[0.06]">
          {[
            { icon: <Truck className="w-5 h-5" />, title: 'Pan-India Shiprocket Delivery', desc: 'Delivered crease-free in rigid spiral tubes' },
            { icon: <ShieldCheck className="w-5 h-5" />, title: '300 GSM Archival Cardstock', desc: 'Ultra-thick matte anti-glare museum stock' },
            { icon: <RefreshCw className="w-5 h-5" />, title: '48-Hr Damage Replacement', desc: 'Free replacement if damaged in transit' },
            { icon: <Lock className="w-5 h-5" />, title: 'Razorpay UPI & Cards', desc: 'PCI-DSS encrypted checkout + COD' },
          ].map((item, i) => (
            <div key={i} className="flex items-center gap-4 p-4 rounded-xl bg-[#0B0B10] border border-white/[0.06]">
              <div className="w-11 h-11 rounded-xl bg-[#FF1838]/10 border border-[#FF1838]/20 flex items-center justify-center text-[#FF1838] shrink-0">
                {item.icon}
              </div>
              <div>
                <h4 className="font-display font-semibold text-[#F5F3F3] text-sm">{item.title}</h4>
                <p className="text-xs text-[#A5A1A5] mt-0.5">{item.desc}</p>
              </div>
            </div>
          ))}
        </div>

        {/* Main Columns */}
        <div className="grid grid-cols-1 md:grid-cols-5 gap-10 py-14 border-b border-white/[0.06]">
          <div className="md:col-span-2 space-y-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full p-[1.5px] bg-gradient-to-br from-[#FF1838] to-[#2A1016]">
                <div className="w-full h-full rounded-full overflow-hidden bg-[#09090C]">
                  <img
                    src={BRAND_ASSETS.logo}
                    alt="WALTIER Emblem"
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover scale-110 invert hue-rotate-180 contrast-125 mix-blend-lighten"
                  />
                </div>
              </div>
              <div>
                <span className="font-display font-bold text-lg tracking-[0.18em] text-[#F5F3F3] block leading-none">
                  WALTIER
                </span>
                <span className="text-[9px] tracking-[0.26em] text-[#FF1838] uppercase font-semibold block mt-1">
                  POSTER COMPANY
                </span>
              </div>
            </div>
            <p className="text-sm text-[#A5A1A5] leading-relaxed max-w-sm">
              India&apos;s luxury Japanese-inspired wall art studio. Museum-grade 300 GSM anime posters, monochrome manga panels, gallery frames, and bespoke custom prints.
            </p>
            <div className="flex items-center gap-3 pt-1">
              {[
                { label: 'Instagram', icon: <Instagram className="w-4 h-4" /> },
                { label: 'Twitter', icon: <Twitter className="w-4 h-4" /> },
                { label: 'YouTube', icon: <Youtube className="w-4 h-4" /> },
              ].map((s) => (
                <button
                  key={s.label}
                  type="button"
                  onClick={() => setCurrentView('contact')}
                  aria-label={s.label}
                  className="w-9 h-9 rounded-full bg-[#101016] border border-white/[0.08] hover:border-[#FF1838] hover:bg-[#FF1838] hover:text-white flex items-center justify-center transition cursor-pointer"
                >
                  {s.icon}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-3">
            <h5 className="font-display font-semibold text-[#F5F3F3] text-xs uppercase tracking-[0.16em]">Collections</h5>
            <ul className="space-y-2.5 text-sm">
              <li><button type="button" onClick={() => goCategory('anime-posters')} className="hover:text-[#F5F3F3] transition cursor-pointer">Anime Posters</button></li>
              <li><button type="button" onClick={() => goCategory('manga-art')} className="hover:text-[#F5F3F3] transition cursor-pointer">Manga Art Panels</button></li>
              <li><button type="button" onClick={() => goCategory('poster-bundles')} className="hover:text-[#F5F3F3] transition cursor-pointer">Poster Bundles</button></li>
              <li><button type="button" onClick={() => goCategory('framed-posters')} className="hover:text-[#F5F3F3] transition cursor-pointer">Framed Art</button></li>
              <li><button type="button" onClick={() => goCategory('stickers')} className="hover:text-[#F5F3F3] transition cursor-pointer">Vinyl Stickers</button></li>
              <li><button type="button" onClick={() => goCategory('custom-prints')} className="hover:text-[#F5F3F3] transition cursor-pointer">Custom Prints</button></li>
            </ul>
          </div>

          <div className="space-y-3">
            <h5 className="font-display font-semibold text-[#F5F3F3] text-xs uppercase tracking-[0.16em]">Customer Care</h5>
            <ul className="space-y-2.5 text-sm">
              <li><button type="button" onClick={() => setCurrentView('track')} className="hover:text-[#F5F3F3] transition cursor-pointer">Track Order</button></li>
              <li><button type="button" onClick={() => setCurrentView('account')} className="hover:text-[#F5F3F3] transition cursor-pointer">My Account</button></li>
              <li><button type="button" onClick={() => setCurrentView('wishlist')} className="hover:text-[#F5F3F3] transition cursor-pointer">Saved Wishlist</button></li>
              <li><button type="button" onClick={() => setCurrentView('about')} className="hover:text-[#F5F3F3] transition cursor-pointer">About WALTIER</button></li>
              <li><button type="button" onClick={() => setCurrentView('contact')} className="hover:text-[#F5F3F3] transition cursor-pointer">Contact Support</button></li>
              <li><button type="button" onClick={() => setCurrentView('faq')} className="hover:text-[#F5F3F3] transition cursor-pointer">FAQ &amp; Help</button></li>
            </ul>
          </div>

          <div className="space-y-3">
            <h5 className="font-display font-semibold text-[#F5F3F3] text-xs uppercase tracking-[0.16em]">Legal &amp; Trust</h5>
            <ul className="space-y-2.5 text-sm">
              <li><button type="button" onClick={() => setCurrentView('shipping-policy')} className="hover:text-[#F5F3F3] transition cursor-pointer">Shipping Policy</button></li>
              <li><button type="button" onClick={() => setCurrentView('return-policy')} className="hover:text-[#F5F3F3] transition cursor-pointer">Return &amp; Replacement</button></li>
              <li><button type="button" onClick={() => setCurrentView('privacy-policy')} className="hover:text-[#F5F3F3] transition cursor-pointer">Privacy Policy</button></li>
              <li><button type="button" onClick={() => setCurrentView('terms')} className="hover:text-[#F5F3F3] transition cursor-pointer">Terms of Service</button></li>
              <li><button type="button" onClick={() => setCurrentView('copyright')} className="hover:text-[#F5F3F3] transition cursor-pointer">Copyright &amp; Takedown</button></li>
            </ul>
          </div>
        </div>

        {/* Bottom Copyright */}
        <div className="pt-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[#A5A1A5]/80">
          <p>© {new Date().getFullYear()} WALTIER Poster Company India. All rights reserved.</p>
          <div className="flex items-center gap-3">
            <span>Razorpay Verified</span>
            <span aria-hidden="true">·</span>
            <span>Shiprocket Express</span>
            <span aria-hidden="true">·</span>
            <span>Crafted in India</span>
          </div>
        </div>
      </div>
    </footer>
  );
};
