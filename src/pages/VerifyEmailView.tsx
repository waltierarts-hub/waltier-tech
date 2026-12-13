import React, { useState, useEffect } from 'react';
import { ArrowLeft, Mail, AlertCircle, CheckCircle2 } from 'lucide-react';
import { apiVerifyEmail } from '../lib/api';

export const VerifyEmailView = ({ setCurrentView }: { setCurrentView: (v: string) => void }) => {
  const [token, setToken] = useState('');
  const [loading, setLoading] = useState(true);
  const [verified, setVerified] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    setToken(new URLSearchParams(window.location.search).get('token') || '');
  }, []);

  useEffect(() => {
    let cancelled = false;
    const run = async () => {
      if (!token) {
        setError('Missing verification token.');
        setLoading(false);
        return;
      }
      try {
        const data = await apiVerifyEmail(token);
        if (data?.success) {
          setVerified(true);
        } else {
          setError(data?.error || 'Verification failed.');
        }
      } catch (err: any) {
        setError(err?.message || 'Verification failed. The link may have expired.');
      } finally {
        if (!cancelled) setLoading(false);
      }
    };
    run();
    return () => { cancelled = true; };
  }, [token]);

  if (loading) {
    return (
      <div className="bg-[#050507] min-h-screen flex items-center justify-center px-6">
        <div className="max-w-sm w-full space-y-6 text-center">
          <span className="text-[10px] font-bold tracking-widest text-[#A5A1A5] uppercase">WALTIER</span>
          <div className="w-10 h-10 border-2 border-[#FF1838]/50 rounded-full border-t-transparent animate-spin flex items-center justify-center mx-auto">
            <span className="text-[#FF1838] text-[10px] font-bold">•</span>
          </div>
          <p className="text-xs text-[#A5A1A5]">Verifying your email…</p>
        </div>
      </div>
    );
  }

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

        <div className="bg-[#0E0E14] border border-white/[0.08] p-8 sm:p-12 rounded-3xl shadow-[0_0_40px_rgba(255,24,56,0.15)] text-center">
          {verified ? (
            <>
              <div className="w-14 h-14 bg-emerald-500/10 border border-emerald-500/30 rounded-full flex items-center justify-center mx-auto text-emerald-400">
                <CheckCircle2 className="w-8 h-8" />
              </div>
              <h2 className="font-display font-bold text-2xl text-[#F5F3F3]">Email Verified</h2>
              <p className="text-center text-xs text-[#A5A1A5]">
                Your WALTIER collector account email is now verified. You can sign in and start collecting.
              </p>
              <button
                type="button"
                onClick={() => setCurrentView('home')}
                className="glow-crimson w-full bg-[#FF1838] hover:bg-[#E01130] text-white text-xs font-semibold px-7 py-3 rounded-full transition cursor-pointer"
              >
                Sign In
              </button>
            </>
          ) : (
            <>
              <div className="w-14 h-14 bg-[#FF1838]/10 border border-[#FF1838]/30 rounded-full flex items-center justify-center mx-auto text-[#FF5368]">
                <AlertCircle className="w-8 h-8" />
              </div>
              <h2 className="font-display font-bold text-2xl text-[#F5F3F3]">Verification Failed</h2>
              <p className="text-center text-xs text-[#A5A1A5]">{error || 'The verification link is invalid or expired.'}</p>
              <button
                type="button"
                onClick={() => setCurrentView('home')}
                className="text-[#FF5368] text-xs font-semibold underline hover:text-[#F5F3F3] cursor-pointer p-1"
              >
                Request a new verification link
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
