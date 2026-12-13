import React, { useState } from 'react';
import { CartItem } from '../types';
import { apiCustomUploadFile } from '../lib/api';
import {
  Upload,
  ShieldAlert,
  ArrowRight,
  Frame,
  Image as ImageIcon,
  ZoomIn,
  Move,
  RotateCcw,
  CheckCircle2,
  Wand2,
} from 'lucide-react';

interface CustomBuilderViewProps {
  onAddCustomToCart: (item: CartItem) => void;
  setCurrentView: (view: string) => void;
}

const FINISH_OPTIONS = [
  { id: 'matte', name: 'Museum Matte Laminate', extra: 0 },
  { id: 'glossy', name: 'Ultra-HD Glossy UV', extra: 30 },
  { id: 'canvas', name: 'Archival Linen Canvas', extra: 60 },
];

const FRAME_OPTIONS = [
  { id: 'none', name: 'Unframed Print Only', extra: 0 },
  { id: 'black-wood', name: 'Matte Black Wood Frame', extra: 399 },
  { id: 'white-minimal', name: 'Gallery White Frame', extra: 399 },
  { id: 'walnut-oak', name: 'Smoked Walnut Frame', extra: 449 },
];

export const CustomBuilderView: React.FC<CustomBuilderViewProps> = ({
  onAddCustomToCart,
}) => {
  const [uploadedImage, setUploadedImage] = useState<string | null>(null);
  const [fileName, setFileName] = useState('');
  const [uploadProgress, setUploadProgress] = useState(0);
  const [isUploading, setIsUploading] = useState(false);

  const [size, setSize] = useState<'A4' | 'A3'>('A3');
  const [finishId, setFinishId] = useState('matte');
  const [frameId, setFrameId] = useState('none');
  const [previewMode, setPreviewMode] = useState<'studio' | 'wall'>('wall');

  // Interactive crop/position state
  const [zoom, setZoom] = useState(1);
  const [posX, setPosX] = useState(50);
  const [posY, setPosY] = useState(50);

  const [rightsConfirmed, setRightsConfirmed] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  const sizePrices = { A4: 179, A3: 279 };
  const finishObj = FINISH_OPTIONS.find((f) => f.id === finishId) || FINISH_OPTIONS[0];
  const frameObj = FRAME_OPTIONS.find((f) => f.id === frameId) || FRAME_OPTIONS[0];
  const totalPrice = sizePrices[size] + finishObj.extra + frameObj.extra;

  const frameBorderClass =
    frameId === 'white-minimal'
      ? 'border-[12px] border-[#EAE6DF]'
      : frameId === 'walnut-oak'
      ? 'border-[12px] border-[#4A2E1B]'
      : frameId === 'black-wood'
      ? 'border-[12px] border-[#111116]'
      : 'border border-white/15';

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      setErrorMsg('Please upload a valid JPG, PNG, or WebP artwork file.');
      return;
    }

    if (file.size > 15 * 1024 * 1024) {
      setErrorMsg('File size must be under 15 MB.');
      return;
    }

    setErrorMsg('');
    setSuccessMsg('');
    setFileName(file.name);
    setIsUploading(true);
    setUploadProgress(20);

    setUploadProgress(100);
    // Persist artwork to the WALTIER backend (POST /api/custom-upload)
    try {
      const uploaded = await apiCustomUploadFile(file);
      if (uploaded?.success && uploaded.url) {
        setUploadedImage(uploaded.url);
      } else {
        const reader = new FileReader();
        reader.onload = (event) => {
          const dataUrl = event.target?.result as string;
          setUploadedImage(dataUrl);
        };
        reader.readAsDataURL(file);
      }
    } catch {
      const reader = new FileReader();
      reader.onload = (event) => {
        const dataUrl = event.target?.result as string;
        setUploadedImage(dataUrl);
      };
      reader.readAsDataURL(file);
    }
    setTimeout(() => {
      setIsUploading(false);
      setZoom(1);
      setPosX(50);
      setPosY(50);
    }, 280);
  };

  const resetCrop = () => {
    setZoom(1);
    setPosX(50);
    setPosY(50);
  };

  const handleAddToCart = () => {
    if (!uploadedImage) {
      setErrorMsg('Please upload your artwork before adding to cart.');
      return;
    }
    if (!rightsConfirmed) {
      setErrorMsg('Please confirm you own or have reproduction permission for this artwork.');
      return;
    }

    const customCartItem: CartItem = {
      cartItemId: `custom_${Date.now()}`,
      productId: 'wlt-custom',
      name: `Custom WALTIER Print (${size}) — ${fileName || 'Personal Art'}`,
      image: uploadedImage,
      price: totalPrice,
      size,
      finish: finishObj.name,
      frame: frameId !== 'none' ? frameObj.name : undefined,
      quantity: 1,
      isCustom: true,
      customImageUrl: uploadedImage,
    };

    onAddCustomToCart(customCartItem);
    setErrorMsg('');
    setSuccessMsg('Custom poster added to your WALTIER cart!');
  };

  return (
    <div className="bg-[#050507] min-h-screen">
      <div className="max-w-[1380px] mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-10">
        {/* Header */}
        <div className="text-center max-w-2xl mx-auto space-y-3">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#FF1838]/12 border border-[#FF1838]/35 text-[#FF5368] text-[11px] font-bold tracking-[0.2em] uppercase">
            <Wand2 className="w-3.5 h-3.5" />
            <span>WALTIER BESPOKE STUDIO</span>
          </div>
          <h1 className="font-display font-extrabold text-3xl sm:text-5xl text-[#F5F3F3]">
            Custom Poster <span className="text-[#FF1838]">Builder</span>
          </h1>
          <p className="text-sm text-[#A5A1A5] leading-relaxed">
            Upload your original artwork, manga panel, or wallpaper. Frame it live on an obsidian wall, fine-tune the crop, and print on heavyweight 300 GSM archival cardstock.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Left: Interactive Live Preview & Cropper */}
          <div className="lg:col-span-7 space-y-5">
            <div className="bg-[#0E0E14] border border-white/[0.08] p-5 sm:p-7 rounded-3xl shadow-2xl space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h3 className="font-display font-bold text-base text-[#F5F3F3]">
                  1. Artwork Upload & Live Wall Preview
                </h3>

                {uploadedImage && (
                  <div className="inline-flex p-1 rounded-xl bg-[#07070A] border border-white/[0.08]">
                    <button
                      type="button"
                      onClick={() => setPreviewMode('wall')}
                      className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer ${
                        previewMode === 'wall'
                          ? 'bg-[#FF1838] text-white'
                          : 'text-[#A5A1A5] hover:text-white'
                      }`}
                    >
                      <Frame className="w-3.5 h-3.5" />
                      <span>Dark Wall</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setPreviewMode('studio')}
                      className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer ${
                        previewMode === 'studio'
                          ? 'bg-[#FF1838] text-white'
                          : 'text-[#A5A1A5] hover:text-white'
                      }`}
                    >
                      <ImageIcon className="w-3.5 h-3.5" />
                      <span>Full Print</span>
                    </button>
                  </div>
                )}
              </div>

              {isUploading && (
                <div className="space-y-2 py-8">
                  <div className="flex justify-between text-xs text-[#A5A1A5]">
                    <span>Calibrating artwork resolution...</span>
                    <span className="font-mono-num text-[#FF5368]">{uploadProgress}%</span>
                  </div>
                  <div className="w-full h-2 rounded-full bg-[#191924] overflow-hidden">
                    <div
                      className="h-full bg-gradient-to-r from-[#FF1838] to-[#FF5368] transition-all duration-300"
                      style={{ width: `${uploadProgress}%` }}
                    />
                  </div>
                </div>
              )}

              {!uploadedImage && !isUploading && (
                <label className="border-2 border-dashed border-white/15 hover:border-[#FF1838] rounded-2xl p-12 sm:p-16 flex flex-col items-center justify-center cursor-pointer bg-[#08080C] hover:bg-[#110B0E] transition group text-center">
                  <div className="w-16 h-16 rounded-2xl bg-[#FF1838]/12 border border-[#FF1838]/30 flex items-center justify-center text-[#FF1838] mb-4 group-hover:scale-110 transition">
                    <Upload className="w-7 h-7" />
                  </div>
                  <p className="font-display font-bold text-base text-[#F5F3F3]">
                    Click to upload your artwork
                  </p>
                  <p className="text-xs text-[#A5A1A5] mt-1.5 max-w-sm">
                    Supports high-resolution JPG, PNG, or WebP up to 15 MB. Recommended 2000px+ for razor-sharp A3 prints.
                  </p>
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    onChange={handleFileUpload}
                    className="hidden"
                  />
                </label>
              )}

              {uploadedImage && !isUploading && (
                <div className="space-y-5">
                  {/* Live Mockup Canvas */}
                  {previewMode === 'wall' ? (
                    <div className="relative aspect-[4/3] rounded-2xl bg-[radial-gradient(circle_at_50%_18%,#291019_0%,#0B0B10_58%,#050507_100%)] border border-white/[0.08] flex flex-col items-center justify-center p-8 overflow-hidden">
                      <div className="absolute top-5 inset-x-20 h-1 bg-[#FF1838]/75 blur-md rounded-full" />
                      <div
                        className={`relative h-[86%] aspect-[3/4] bg-[#08080C] shadow-[0_32px_70px_rgba(0,0,0,0.95),0_0_45px_rgba(255,24,56,0.18)] overflow-hidden transition-all duration-300 ${frameBorderClass}`}
                      >
                        <img
                          src={uploadedImage}
                          alt="Custom Wall Preview"
                          className="w-full h-full object-cover transition-transform duration-150"
                          style={{
                            objectPosition: `${posX}% ${posY}%`,
                            transform: `scale(${zoom})`,
                          }}
                        />
                      </div>
                      <span className="mt-4 text-[10px] font-mono-num uppercase tracking-[0.2em] text-[#A5A1A5]">
                        {size} ({size === 'A4' ? '210 × 297 mm' : '297 × 420 mm'}) · {frameObj.name}
                      </span>
                    </div>
                  ) : (
                    <div className="relative aspect-[3/4] max-w-md mx-auto rounded-2xl overflow-hidden bg-[#08080C] border border-white/15">
                      <img
                        src={uploadedImage}
                        alt="Custom Full Print Preview"
                        className="w-full h-full object-cover transition-transform duration-150"
                        style={{
                          objectPosition: `${posX}% ${posY}%`,
                          transform: `scale(${zoom})`,
                        }}
                      />
                    </div>
                  )}

                  {/* Interactive Crop & Framing Sliders */}
                  <div className="rounded-2xl bg-[#08080C] border border-white/[0.07] p-4 space-y-4">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold uppercase tracking-wider text-[#F5F3F3] flex items-center gap-1.5">
                        <Move className="w-3.5 h-3.5 text-[#FF1838]" />
                        Crop &amp; Position Adjustment
                      </span>
                      <button
                        type="button"
                        onClick={resetCrop}
                        className="inline-flex items-center gap-1 text-[11px] text-[#A5A1A5] hover:text-white cursor-pointer"
                      >
                        <RotateCcw className="w-3 h-3" />
                        Reset
                      </button>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                      <label className="space-y-1.5">
                        <span className="flex justify-between text-[11px] text-[#A5A1A5]">
                          <span className="flex items-center gap-1">
                            <ZoomIn className="w-3 h-3 text-[#FF5368]" /> Zoom
                          </span>
                          <span className="font-mono-num text-[#F5F3F3]">{Math.round(zoom * 100)}%</span>
                        </span>
                        <input
                          type="range"
                          min="1"
                          max="2"
                          step="0.05"
                          value={zoom}
                          onChange={(e) => setZoom(parseFloat(e.target.value))}
                          className="w-full accent-[#FF1838] cursor-pointer"
                        />
                      </label>

                      <label className="space-y-1.5">
                        <span className="flex justify-between text-[11px] text-[#A5A1A5]">
                          <span>Pan Horizontal</span>
                          <span className="font-mono-num text-[#F5F3F3]">{posX}%</span>
                        </span>
                        <input
                          type="range"
                          min="0"
                          max="100"
                          value={posX}
                          onChange={(e) => setPosX(parseInt(e.target.value, 10))}
                          className="w-full accent-[#FF1838] cursor-pointer"
                        />
                      </label>

                      <label className="space-y-1.5">
                        <span className="flex justify-between text-[11px] text-[#A5A1A5]">
                          <span>Pan Vertical</span>
                          <span className="font-mono-num text-[#F5F3F3]">{posY}%</span>
                        </span>
                        <input
                          type="range"
                          min="0"
                          max="100"
                          value={posY}
                          onChange={(e) => setPosY(parseInt(e.target.value, 10))}
                          className="w-full accent-[#FF1838] cursor-pointer"
                        />
                      </label>
                    </div>
                  </div>

                  {/* File info strip */}
                  <div className="flex items-center justify-between text-xs text-[#A5A1A5] bg-[#08080C] px-4 py-3 rounded-xl border border-white/[0.07]">
                    <span className="truncate max-w-[260px]">
                      File: <strong className="text-[#F5F3F3]">{fileName}</strong>
                    </span>
                    <button
                      type="button"
                      onClick={() => setUploadedImage(null)}
                      className="text-[#FF5368] hover:text-[#FF1838] font-semibold cursor-pointer"
                    >
                      Replace Artwork
                    </button>
                  </div>
                </div>
              )}

              {errorMsg && (
                <div className="p-3.5 rounded-xl bg-[#FF1838]/12 border border-[#FF1838]/40 text-xs text-[#FF5368] font-medium">
                  {errorMsg}
                </div>
              )}
              {successMsg && (
                <div className="p-3.5 rounded-xl bg-emerald-500/12 border border-emerald-500/35 text-xs text-emerald-400 font-medium flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  <span>{successMsg}</span>
                </div>
              )}
            </div>

            {/* Copyright & Rights Confirmation */}
            <div className="bg-[#0E0E14] border border-white/[0.08] p-6 rounded-2xl space-y-3">
              <div className="flex items-start gap-3">
                <ShieldAlert className="w-5 h-5 text-[#FF1838] shrink-0 mt-0.5" />
                <div className="space-y-1.5 text-xs text-[#A5A1A5]">
                  <h4 className="font-display font-bold text-[#F5F3F3]">
                    Copyright &amp; Personal Print Policy
                  </h4>
                  <p className="leading-relaxed">
                    WALTIER respects creator copyrights. By uploading an image, you confirm you own the artwork or are printing it strictly for personal, non-commercial wall decoration.
                  </p>
                </div>
              </div>

              <label className="flex items-center gap-2.5 pt-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={rightsConfirmed}
                  onChange={(e) => setRightsConfirmed(e.target.checked)}
                  className="w-4 h-4 rounded accent-[#FF1838] cursor-pointer"
                />
                <span className="text-xs text-[#F5F3F3]">
                  I confirm I own or have permission to print this artwork.
                </span>
              </label>
            </div>
          </div>

          {/* Right: Specifications & Live Pricing */}
          <div className="lg:col-span-5 bg-[#0E0E14] border border-white/[0.08] p-6 sm:p-8 rounded-3xl shadow-2xl space-y-6 lg:sticky lg:top-24">
            <h3 className="font-display font-bold text-lg text-[#F5F3F3] border-b border-white/[0.08] pb-4">
              2. Configure Your Print
            </h3>

            {/* Size */}
            <div className="space-y-3">
              <label className="block text-xs font-bold uppercase text-[#A5A1A5] tracking-[0.16em]">
                Select Poster Size
              </label>
              <div className="grid grid-cols-2 gap-3">
                {(['A4', 'A3'] as const).map((sz) => (
                  <button
                    key={sz}
                    type="button"
                    onClick={() => setSize(sz)}
                    className={`p-4 rounded-xl border text-left transition cursor-pointer ${
                      size === sz
                        ? 'bg-[#FF1838]/12 border-[#FF1838] text-white'
                        : 'bg-[#08080C] border-white/10 text-[#A5A1A5] hover:border-white/25'
                    }`}
                  >
                    <p className="font-display font-bold text-sm text-[#F5F3F3]">{sz} Collector Print</p>
                    <p className="text-[11px] text-[#A5A1A5] mt-0.5">
                      {sz === 'A4' ? '210 × 297 mm' : '297 × 420 mm'}
                    </p>
                    <p className="font-mono-num text-sm font-bold text-[#FF5368] mt-1.5">
                      ₹{sizePrices[sz]}
                    </p>
                  </button>
                ))}
              </div>
            </div>

            {/* Finish */}
            <div className="space-y-3">
              <label className="block text-xs font-bold uppercase text-[#A5A1A5] tracking-[0.16em]">
                Paper Finish (300 GSM)
              </label>
              <div className="space-y-2">
                {FINISH_OPTIONS.map((fin) => (
                  <button
                    key={fin.id}
                    type="button"
                    onClick={() => setFinishId(fin.id)}
                    className={`w-full px-4 py-3 rounded-xl border flex items-center justify-between text-left transition cursor-pointer ${
                      finishId === fin.id
                        ? 'bg-[#FF1838]/12 border-[#FF1838]'
                        : 'bg-[#08080C] border-white/10 hover:border-white/25'
                    }`}
                  >
                    <span className="text-xs font-semibold text-[#F5F3F3]">{fin.name}</span>
                    <span className="font-mono-num text-xs text-[#FF5368]">
                      {fin.extra === 0 ? 'Included' : `+₹${fin.extra}`}
                    </span>
                  </button>
                ))}
              </div>
            </div>

            {/* Frame */}
            <div className="space-y-3">
              <label className="block text-xs font-bold uppercase text-[#A5A1A5] tracking-[0.16em]">
                Gallery Frame
              </label>
              <div className="grid grid-cols-2 gap-2.5">
                {FRAME_OPTIONS.map((fr) => (
                  <button
                    key={fr.id}
                    type="button"
                    onClick={() => setFrameId(fr.id)}
                    className={`p-3 rounded-xl border text-left transition cursor-pointer ${
                      frameId === fr.id
                        ? 'bg-[#FF1838]/12 border-[#FF1838]'
                        : 'bg-[#08080C] border-white/10 hover:border-white/25'
                    }`}
                  >
                    <p className="text-xs font-semibold text-[#F5F3F3]">{fr.name}</p>
                    <p className="font-mono-num text-[11px] text-[#FF5368] mt-1">
                      {fr.extra === 0 ? 'Included' : `+₹${fr.extra}`}
                    </p>
                  </button>
                ))}
              </div>
            </div>

            {/* Price & Add CTA */}
            <div className="pt-5 border-t border-white/[0.08] space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <span className="text-xs text-[#A5A1A5] block">Total Bespoke Print</span>
                  <span className="text-[11px] text-[#A5A1A5]">Includes crush-proof protective packaging</span>
                </div>
                <span className="font-mono-num font-extrabold text-3xl text-[#F5F3F3]">₹{totalPrice}</span>
              </div>

              <button
                type="button"
                onClick={handleAddToCart}
                className="glow-crimson w-full bg-gradient-to-r from-[#FF1838] to-[#D6112C] hover:from-[#FF2C49] hover:to-[#FF1838] text-white py-4 rounded-xl font-display font-semibold text-sm flex items-center justify-center gap-2 transition cursor-pointer"
              >
                <span>Add Custom Poster to Cart</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
