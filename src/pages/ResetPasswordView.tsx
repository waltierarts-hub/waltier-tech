import React, { useState, useEffect } from 'react';
import { ArrowLeft, Lock, AlertCircle, CheckCircle2, Eye, EyeOff } from 'lucide-react';
import { apiResetPassword } from '../lib/api';

export const ResetPasswordView = ({ setCurrentView }: { setCurrentView: (v: string) => void }) => {
  const [token, setToken] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    setToken(new URLSearchParams(window.location.search).get('token') || '');
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!token) {
      setError('Missing reset token. Please request a new reset link.');
      return;
    }
    if (password !== confirm) {
      setError('Passwords do not match.');
      return;
    }
    if (password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }
    setLoading(true);
    try {
      await apiResetPassword(token, password);
      setDone(true);
    } catch (err: any) {
      setError(err?.message || 'Reset failed. The link may have expired.');
    } finally {
      setLoading(false);
    }
  };

  if (done) {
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
          <h2 className="font-display font-bold text-2xl text-center text-[#F5F3F3]">Password reset</h2>
          <p className="text-center text-xs text-[#A5A1A5]">
            Your WALTIER account password has been reset successfully. You can now sign in with your new password.
          </p>
          <button
            type="button"
            onClick={() => setCurrentView('home')}
            className="glow-crimson w-full bg-[#FF1838] hover:bg-[#E01130] text-white text-xs font-semibold px-7 py-3 rounded-full transition cursor-pointer"
          >
            Sign In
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
          {token ? (
            <div className="space-y-1">
              <h2 className="font-display font-bold text-2xl text-[#F5F3F3]">Reset Password</h2>
              <p className="text-xs text-[#A5A1A5]">Create a new password for your WALTIER collector account.</p>
            </div>
          ) : (
            <div className="space-y-1">
              <h2 className="font-display font-bold text-2xl text-[#F5F3F3]">Reset Link Invalid</h2>
              <p className="text-xs text-[#A5A1A5]">The reset token is missing or has expired. Please request a new link.</p>
            </div>
          )}

          {error && (
            <div className="rounded-xl p-3 bg-[#FF1838]/10 border border-[#FF1838]/30 items-start gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 text-[#FF5368]" />
              <span className="text-xs text-[#FF5368]">{error}</span>
            </div>
          )}

          {token && (
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-2">
                <label className="block text-xs font-medium text-[#A5A1A5] mb-1">New Password *</label>
                <div className="relative">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    autoComplete="new-password"
                    placeholder="••••••••"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full bg-[#08080C] border border-white/10 focus:border-[#FF1838] rounded-xl px-4 py-3 text-xs text-[#F5F3F3] focus:outline-none pr-10"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-3.5 text-[10px] text-[#A5A1A5] hover:text-[#F5F3F3]"
                  >
                    {showPassword ? 'Hide' : 'Show'}
                  </button>
                </div>
              </div>
              <div className="space-y-2">
                <label className="block text-xs font-medium text-[#A5A1A5] mb-1">Confirm Password *</label>
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  autoComplete="new-password"
                  placeholder="••••••••"
                  value={confirm}
                  onChange={(e) => setConfirm(e.target.value)}
                  className="w-full bg-[#08080C] border border-white/10 focus:border-[#FF1838] rounded-xl px-4 py-3 text-xs text-[#F5F3F3] focus:outline-none"
                />
              </div>

              <Lock className="w-5 h-5 text-[#A5A1A5] mx-auto opacity-50" />
              <button
                type="submit"
                disabled={loading}
                className="glow-crimson w-full bg-[#FF1838] hover:bg-[#E01130] disabled:opacity-50 text-white text-xs font-semibold px-7 py-3 rounded-full transition cursor-pointer"
              >
                {loading ? 'Resetting...' : 'Reset Password'}
              </button>
            </form>
          )}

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
