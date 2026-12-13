import React, { useState } from 'react';
import { Tag, X, Check } from 'lucide-react';

export const AnnouncementBar: React.FC = () => {
  const [isVisible, setIsVisible] = useState(true);
  const [copied, setCopied] = useState(false);

  if (!isVisible) return null;

  const handleCopyCode = () => {
    try {
      navigator.clipboard?.writeText('WALTIER10');
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // ignore clipboard errors in restricted iframes
    }
  };

  return (
    <div className="bg-[#070609] text-[#F5F3F3] text-xs py-2 px-4 border-b border-[#FF1838]/20 relative z-50">
      <div className="max-w-7xl mx-auto flex items-center justify-center gap-2 pr-6">
        <Tag className="w-3.5 h-3.5 text-[#FF1838] shrink-0" />
        <span className="text-[#A5A1A5] tracking-wide truncate">
          <span className="text-[#FF1838] mr-1">✦</span>
          Use Code{' '}
          <button
            type="button"
            onClick={handleCopyCode}
            title="Click to copy code WALTIER10"
            className="text-[#FF1838] font-bold tracking-wider hover:text-[#FF5368] underline decoration-[#FF1838]/50 underline-offset-2 transition cursor-pointer inline-flex items-center gap-1"
          >
            WALTIER10
            {copied && <Check className="w-3 h-3 text-emerald-400 inline" />}
          </button>{' '}
          for <span className="text-[#F5F3F3] font-medium">10% OFF</span> on your first order
        </span>
        {copied && (
          <span className="hidden sm:inline text-[11px] text-emerald-400 font-medium">
            Copied!
          </span>
        )}
      </div>
      <button
        type="button"
        onClick={() => setIsVisible(false)}
        aria-label="Dismiss announcement"
        className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-[#A5A1A5] hover:text-[#F5F3F3] transition cursor-pointer"
      >
        <X className="w-3.5 h-3.5" />
      </button>
    </div>
  );
};
