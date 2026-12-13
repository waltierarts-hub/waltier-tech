import React, { useState } from 'react';
import { ArrowLeft, Mail, Lock, AlertCircle, CheckCircle2 } from 'lucide-react';
import { apiForgotPassword } from '../lib/api';

export const ForgotPasswordView = ({ setCurrentView }: { setCurrentView: (v: string) => void }) => {
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await apiForgotPassword(email);
      setSent(true);
    } catch (err: any) {
      setError(err?.message || 'Unable to send reset link. Please retry.');
    } finally {
      setLoading(false);
    }
  };

  if (sent) {
    return (
      <div className="bg-[#050507] min-h-screen flex items-center justify-center px-6">
        <div className="max-w-sm w-full space-y-6">
          <div className="flex items-center justify-start gap-2">
            <ArrowLeft
              className="w-5 h-5 text-[#A5A1A5] hover:text-[#F5F3F3] cursor-pointer"
              onClick={() => setCurrentView('home')}
            />
            <span className="text-[10px] font-bold tracking-widest text-[#A5A1A5] uppercase">WALTIER</span>
          </div>
          <div className="w-14 h-14 bg-emerald-500/10 border border-emerald-500/30 rounded-full flex items-center justify-center mx-auto text-emerald-400">
            <CheckCircle2 className="w-8 h-8" />
          </div>
          <h2 className="font-display font-bold text-2xl text-center text-[#F5F3F3]">Reset link sent</h2>
          <p className="text-center text-xs text-[#A5A1A5] leading-relaxed">
            If an account exists for {email}, we&apos;ve emailed a password reset link. It expires in 15 minutes.
          </p>
          <button
            type="button"
            onClick={() => setCurrentView('home')}
            className="glow-crimson w-full bg-[#FF1838] hover:bg-[#E01130] text-white text-xs font-semibold px-7 py-3 rounded-full transition cursor-pointer"
          >
            Back to Shop
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-[#050507] min-h-screen flex items-center justify-center px-6">
      <div className="max-w-sm w-full space-y-5">
        <div className="flex items-center justify-start gap-2">
          <ArrowLeft
            className="w-5 h-5 text-[#A5A1A5] hover:text-[#F5F3F3] cursor-pointer"
            onClick={() => setCurrentView('home')}
          />
          <span className="text-[10px] font-bold tracking-widest text-[#A5A1A5] uppercase">WALTIER</span>
        </div>

        <div className="bg-[#0E0E14] border border-white/[0.08] p-8 sm:p-12 rounded-3xl shadow-[0_0_40px_rgba(255,24,56,0.15)]">
          <div className="space-y-1">
            <h2 className="font-display font-bold text-2xl text-[#F5F3F3]">Forgot Password?</h2>
            <p className="text-xs text-[#A5A1A5]">Enter your WALTIER collector email. We&apos;ll send you a secure link to reset your password.</p>
          </div>

          {error && (
            <div className="rounded-xl p-3 bg-[#FF1838]/10 border border-[#FF1838]/30 items-start gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 text-[#FF5368]" />
              <span className="text-xs text-[#FF5368]">{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <label className="block text-xs font-medium text-[#A5A1A5] mb-1">Email Address *</label>
              <input
                type="email"
                required
                autoComplete="email"
                placeholder="collector@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full bg-[#08080C] border border-white/10 focus:border-[#FF1838] rounded-xl px-4 py-3 text-xs text-[#F5F3F3] focus:outline-none"
              />
            </div>

            <Mail className="w-5 h-5 text-[#A5A1A5] mx-auto opacity-50" />
            <button
              type="submit"
              disabled={loading}
              className="glow-crimson w-full bg-[#FF1838] hover:bg-[#E01130] disabled:opacity-50 text-white text-xs font-semibold px-7 py-3 rounded-full transition cursor-pointer"
            >
              {loading ? 'Sending...' : 'Send Reset Link'}
            </button>
          </form>

          <p className="text-center text-[10px] text-[#A5A1A5] space-y-1">
            <span>Remember your password?</span>
            <button
              type="button"
              onClick={() => setCurrentView('home')}
              className="text-[#FF5368] font-semibold underline hover:text-[#F5F3F3] cursor-pointer p-1"
            >
              Sign in
            </button>
          </p>
        </div>
      </div>
    </div>
  );
};
