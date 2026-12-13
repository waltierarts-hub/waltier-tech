import React, { useState } from 'react';
import { X, User, Lock, Mail, ArrowRight } from 'lucide-react';
import { apiLogin, apiRegister } from '../lib/api';

interface AuthModalProps {
  isOpen: boolean;
  onClose: () => void;
  onLogin: (user: any) => void;
  onForgotPassword?: () => void;
}

export const AuthModal: React.FC<AuthModalProps> = ({ isOpen, onClose, onLogin, onForgotPassword }) => {
  const [isRegister, setIsRegister] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setLoading(true);

    try {
      if (isRegister) {
        const data = await apiRegister(name, email, password);
        localStorage.setItem('waltier_token', data.token);
        localStorage.setItem('waltier_user', JSON.stringify(data.user));
        onLogin(data.user);
        onClose();
        return;
      }

      const data = await apiLogin(email, password);
      localStorage.setItem('waltier_token', data.token);
      localStorage.setItem('waltier_user', JSON.stringify(data.user));
      onLogin(data.user);
      onClose();
    } catch (err: any) {
      setErrorMsg(err?.message || 'Network error. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto px-4 flex items-center justify-center">
      <div className="fixed inset-0 bg-black/80 backdrop-blur-md" onClick={onClose} />

      <div className="relative w-full max-w-md bg-[#0E0E14] border border-white/12 rounded-3xl shadow-[0_30px_90px_rgba(0,0,0,0.9)] overflow-hidden z-10 animate-scaleUp">
        <div className="p-6 border-b border-white/[0.08] flex items-center justify-between bg-[#13131C]">
          <div>
            <h3 className="font-display font-bold text-lg text-[#F5F3F3]">
              {isRegister ? 'Join WALTIER Collectors' : 'Sign In to WALTIER'}
            </h3>
            <p className="text-xs text-[#A5A1A5] mt-0.5">
              Access your wishlist, orders &amp; Shiprocket tracking
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="w-8 h-8 rounded-full bg-[#09090D] border border-white/10 flex items-center justify-center text-[#A5A1A5] hover:text-white transition cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {isRegister && (
            <div>
              <label className="block text-xs font-medium text-[#A5A1A5] mb-1.5">Full Name</label>
              <div className="relative">
                <User className="absolute left-3.5 top-3 w-4 h-4 text-[#A5A1A5]" />
                <input
                  type="text"
                  required
                  placeholder="Aarav Kulkarni"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full bg-[#08080C] border border-white/10 focus:border-[#FF1838] rounded-xl pl-10 pr-4 py-2.5 text-xs text-[#F5F3F3] focus:outline-none"
                />
              </div>
            </div>
          )}

          <div>
            <label className="block text-xs font-medium text-[#A5A1A5] mb-1.5">Email Address</label>
            <div className="relative">
              <Mail className="absolute left-3.5 top-3 w-4 h-4 text-[#A5A1A5]" />
              <input
                type="email"
                required
                placeholder="collector@waltier.in"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full bg-[#08080C] border border-white/10 focus:border-[#FF1838] rounded-xl pl-10 pr-4 py-2.5 text-xs text-[#F5F3F3] focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#A5A1A5] mb-1.5">Password</label>
            <div className="relative">
              <Lock className="absolute left-3.5 top-3 w-4 h-4 text-[#A5A1A5]" />
              <input
                type="password"
                required
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full bg-[#08080C] border border-white/10 focus:border-[#FF1838] rounded-xl pl-10 pr-4 py-2.5 text-xs text-[#F5F3F3] focus:outline-none"
              />
            </div>
          </div>

          {!isRegister && onForgotPassword && (
            <div className="text-right mt-1">
              <button
                type="button"
                onClick={onForgotPassword}
                className="text-xs text-[#FF5368] hover:text-[#FF1838] underline underline-offset-4 cursor-pointer"
              >
                Forgot password?
              </button>
            </div>
          )}

          {errorMsg && (
            <p className="text-xs text-[#FF5368] bg-[#FF1838]/10 border border-[#FF1838]/20 p-2.5 rounded-lg text-center">
              {errorMsg}
            </p>
          )}

          <button
            type="submit"
            disabled={loading}
            className="glow-crimson w-full bg-gradient-to-r from-[#FF1838] to-[#D6112C] hover:from-[#FF2C49] hover:to-[#FF1838] text-white py-3.5 rounded-xl font-display font-semibold text-xs flex items-center justify-center gap-2 transition cursor-pointer mt-2 disabled:opacity-60"
          >
            {loading ? (
              <>
                <span className="flex items-center gap-1">Signing in<span className="animate-pulse">.</span></span>
              </>
            ) : (
              <>
                <span>{isRegister ? 'Create Collector Account' : 'Sign In'}</span>
                <ArrowRight className="w-4 h-4" />
              </>
            )}
          </button>

          <div className="text-center pt-1">
            <button
              type="button"
              onClick={() => setIsRegister(!isRegister)}
              className="text-xs text-[#A5A1A5] hover:text-[#F5F3F3] underline underline-offset-4 cursor-pointer"
            >
              {isRegister ? 'Already have an account? Sign In' : "Don't have an account? Register"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
