import React, { useState, useRef, useEffect } from 'react';
import { ShieldCheck, AlertCircle, Loader2, LogOut, Mail, Smartphone } from 'lucide-react';
import { sendOtp, verifyOtp, signOut } from '../lib/api';

interface OtpScreenProps {
  email?: string;
  phone?: string;
  method?: 'email' | 'sms';
  onVerified: () => void;
  onSignedOut: () => void;
}

export const OtpScreen: React.FC<OtpScreenProps> = ({ email, phone, method, onVerified, onSignedOut }) => {
  const [digits, setDigits] = useState(['', '', '', '', '', '']);
  const [error, setError] = useState('');
  const [isVerifying, setIsVerifying] = useState(false);
  const [isResending, setIsResending] = useState(false);
  const [isSendingInitial, setIsSendingInitial] = useState(true);
  const [resendMessage, setResendMessage] = useState('');
  const [showSlowHint, setShowSlowHint] = useState(false);
  const [activeMethod, setActiveMethod] = useState<'email' | 'sms'>(method || 'email');
  const inputRefs = useRef<(HTMLInputElement | null)[]>([]);

  const destination = activeMethod === 'sms' ? phone : email;
  const canSwitch = Boolean(email && phone); // only offer switching if both are on file

  // Send the first code automatically when this screen mounts, so any failure is
  // visible right away (instead of a silent background call during signup).
  useEffect(() => {
    let cancelled = false;
    (async () => {
      setIsSendingInitial(true);
      const slowTimer = setTimeout(() => !cancelled && setShowSlowHint(true), 5000);
      const result = await sendOtp();
      clearTimeout(slowTimer);
      if (cancelled) return;
      setShowSlowHint(false);
      if (!result.ok) {
        setError(result.error || 'We couldn\'t send your code. Tap "Resend it" below to try again.');
      }
      setIsSendingInitial(false);
    })();
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const code = digits.join('');

  const handleDigitChange = (index: number, value: string) => {
    const clean = value.replace(/[^0-9]/g, '').slice(-1);
    const next = [...digits];
    next[index] = clean;
    setDigits(next);
    if (clean && index < 5) {
      inputRefs.current[index + 1]?.focus();
    }
  };

  const handleKeyDown = (index: number, e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Backspace' && !digits[index] && index > 0) {
      inputRefs.current[index - 1]?.focus();
    }
  };

  const handleVerify = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (code.length !== 6) {
      setError('Enter the full 6-digit code.');
      return;
    }

    setIsVerifying(true);
    try {
      const result = await verifyOtp(code);
      if (result.ok) {
        onVerified();
      } else {
        setError(result.error || 'That code is incorrect or has expired.');
      }
    } catch {
      setError('Something went wrong verifying your code. Please try again.');
    } finally {
      setIsVerifying(false);
    }
  };

  const sendVia = async (nextMethod: 'email' | 'sms') => {
    setError('');
    setResendMessage('');
    setIsResending(true);
    const slowTimer = setTimeout(() => setShowSlowHint(true), 5000);
    try {
      const result = await sendOtp(nextMethod);
      setActiveMethod(nextMethod);
      const dest = nextMethod === 'sms' ? phone : email;
      setResendMessage(result.ok ? `A new code has been sent${dest ? ` to ${dest}` : ''}.` : result.error || 'Could not send the code.');
    } catch {
      setResendMessage('Could not send the code. Please try again.');
    } finally {
      clearTimeout(slowTimer);
      setShowSlowHint(false);
      setIsResending(false);
    }
  };

  return (
    <div className="min-h-dvh w-full flex items-center justify-center p-4 sm:p-6 bg-gradient-to-br from-slate-50 via-white to-red-50 relative">
      <div className="w-full max-w-md glass-panel rounded-3xl shadow-xl border border-white/70 p-6 sm:p-8 text-center">
        <div className="w-14 h-14 mx-auto rounded-2xl bg-gradient-to-tr from-red-600 to-rose-600 flex items-center justify-center text-white shadow-lg shadow-red-500/20 border border-red-400/40 mb-4">
          {activeMethod === 'sms' ? <Smartphone className="w-7 h-7" /> : <ShieldCheck className="w-7 h-7" />}
        </div>
        <h2 className="text-xl font-black text-slate-900">
          {activeMethod === 'sms' ? 'Verify Your Phone' : 'Verify Your Email'}
        </h2>

        {isSendingInitial ? (
          <div>
            <p className="text-xs text-slate-500 mt-1.5 leading-relaxed flex items-center justify-center gap-1.5">
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
              <span>Sending your code{destination ? ` to ${destination}` : ''}...</span>
            </p>
            {showSlowHint && (
              <p className="text-[11px] text-amber-600 font-semibold mt-2">
                Taking a while? The server may be waking up from sleep — this can take up to a minute.
              </p>
            )}
          </div>
        ) : (
          <p className="text-xs text-slate-500 mt-1.5 leading-relaxed">
            We {activeMethod === 'sms' ? 'texted' : 'sent'} a 6-digit code to{' '}
            <span className="font-bold text-slate-700">{destination || (activeMethod === 'sms' ? 'your phone' : 'your email')}</span>.
            Enter it below to activate your AgentHQ account.
          </p>
        )}

        <form onSubmit={handleVerify} className="mt-6 space-y-4">
          <div className="flex items-center justify-center gap-2">
            {digits.map((d, i) => (
              <input
                key={i}
                ref={(el) => { inputRefs.current[i] = el; }}
                type="text"
                inputMode="numeric"
                maxLength={1}
                value={d}
                onChange={(e) => handleDigitChange(i, e.target.value)}
                onKeyDown={(e) => handleKeyDown(i, e)}
                className="w-11 h-13 sm:w-12 sm:h-14 text-center text-lg font-black glass-input rounded-xl text-slate-900 outline-none focus:ring-2 focus:ring-red-500/30"
              />
            ))}
          </div>

          {error && (
            <div className="flex items-start space-x-2 p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs font-semibold text-left">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          {resendMessage && !error && (
            <p className="text-[11px] font-semibold text-emerald-600">{resendMessage}</p>
          )}

          <button
            type="submit"
            disabled={isVerifying || code.length !== 6}
            className="w-full py-3 px-5 rounded-xl glass-button-primary text-white text-sm font-black shadow-md transition-all cursor-pointer flex items-center justify-center space-x-2 disabled:opacity-50 disabled:cursor-not-allowed active:scale-98"
          >
            {isVerifying ? <Loader2 className="w-4 h-4 animate-spin" /> : <span>Verify & Continue</span>}
          </button>
        </form>

        <button
          type="button"
          onClick={() => sendVia(activeMethod)}
          disabled={isResending}
          className="mt-4 text-xs font-bold text-red-600 hover:underline cursor-pointer disabled:opacity-50"
        >
          {isResending ? 'Sending...' : "Didn't get a code? Resend it"}
        </button>

        {canSwitch && (
          <p className="text-[11px] text-slate-400 mt-2">
            or{' '}
            <button
              type="button"
              onClick={() => sendVia(activeMethod === 'sms' ? 'email' : 'sms')}
              disabled={isResending}
              className="font-bold text-slate-600 hover:underline cursor-pointer inline-flex items-center gap-1"
            >
              {activeMethod === 'sms' ? <Mail className="w-3 h-3" /> : <Smartphone className="w-3 h-3" />}
              try {activeMethod === 'sms' ? 'email' : 'SMS'} instead
            </button>
          </p>
        )}

        {isResending && showSlowHint && (
          <p className="text-[11px] text-amber-600 font-semibold mt-2">
            Taking a while? The server may be waking up from sleep — this can take up to a minute.
          </p>
        )}

        <div className="mt-6 pt-4 border-t border-slate-100">
          <button
            type="button"
            onClick={() => {
              signOut();
              onSignedOut();
            }}
            className="text-[11px] font-bold text-slate-400 hover:text-slate-600 cursor-pointer inline-flex items-center space-x-1.5"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Sign out and use a different account</span>
          </button>
        </div>
      </div>
    </div>
  );
};
