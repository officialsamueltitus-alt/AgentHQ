import React, { useEffect, useRef, useState } from 'react';
import { KeyRound, Mail, Lock, AlertCircle, Loader2, Eye, EyeOff, CheckCircle2, ArrowLeft } from 'lucide-react';
import { requestPasswordReset, verifyPasswordReset, resetPassword } from '../lib/api';

interface ForgotPasswordScreenProps {
  initialEmail?: string;
  // Set when the user arrived from the "Reset my password" link in the email.
  linkToken?: string;
  // Back to the sign-in page; `email` is passed after a successful reset to pre-fill it.
  onBackToLogin: (email?: string, passwordUpdated?: boolean) => void;
}

type Step = 'email' | 'code' | 'password' | 'done';

const MIN_PASSWORD_LENGTH = 8;
const REDIRECT_DELAY_MS = 3000;

export const ForgotPasswordScreen: React.FC<ForgotPasswordScreenProps> = ({ initialEmail = '', linkToken, onBackToLogin }) => {
  const [step, setStep] = useState<Step>(linkToken ? 'password' : 'email');
  const [email, setEmail] = useState(initialEmail);
  const [digits, setDigits] = useState<string[]>(['', '', '', '', '', '']);
  const [resetToken, setResetToken] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isBusy, setIsBusy] = useState(false);
  const [isCheckingLink, setIsCheckingLink] = useState(Boolean(linkToken));
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');
  const inputRefs = useRef<(HTMLInputElement | null)[]>([]);

  // Arrived from the emailed link: confirm it's still valid before asking for a password.
  useEffect(() => {
    if (!linkToken) return;
    let cancelled = false;
    (async () => {
      const result = await verifyPasswordReset({ token: linkToken });
      if (cancelled) return;
      if (result.ok && result.resetToken) {
        setResetToken(result.resetToken);
      } else {
        setError(result.error || 'This reset link is invalid or has expired. Please request a new one.');
        setStep('email');
      }
      setIsCheckingLink(false);
    })();
    return () => {
      cancelled = true;
    };
  }, [linkToken]);

  // After a successful reset, go back to sign-in automatically.
  useEffect(() => {
    if (step !== 'done') return;
    const timer = setTimeout(() => onBackToLogin(email || undefined, true), REDIRECT_DELAY_MS);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [step]);

  const code = digits.join('');

  const handleSendCode = async (e?: React.FormEvent) => {
    e?.preventDefault();
    setError('');
    setInfo('');
    if (!email.trim()) {
      setError('Enter your registered email address.');
      return;
    }
    setIsBusy(true);
    const result = await requestPasswordReset(email.trim());
    setIsBusy(false);
    if (!result.ok) {
      setError(result.error || "We couldn't send the reset email. Please try again.");
      return;
    }
    setInfo(result.message || 'Check your email for a reset code and link.');
    setDigits(['', '', '', '', '', '']);
    setStep('code');
  };

  const handleDigitChange = (index: number, value: string) => {
    const clean = value.replace(/[^0-9]/g, '');
    // Pasting the whole code into one box fills them all.
    if (clean.length > 1) {
      const next = clean.slice(0, 6).split('');
      setDigits([...next, ...Array(6 - next.length).fill('')]);
      inputRefs.current[Math.min(next.length, 5)]?.focus();
      return;
    }
    const next = [...digits];
    next[index] = clean;
    setDigits(next);
    if (clean && index < 5) inputRefs.current[index + 1]?.focus();
  };

  const handleKeyDown = (index: number, e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Backspace' && !digits[index] && index > 0) inputRefs.current[index - 1]?.focus();
  };

  const handleVerifyCode = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (code.length !== 6) {
      setError('Enter the full 6-digit code.');
      return;
    }
    setIsBusy(true);
    const result = await verifyPasswordReset({ email: email.trim(), code });
    setIsBusy(false);
    if (!result.ok || !result.resetToken) {
      setError(result.error || 'That code is incorrect or has expired.');
      return;
    }
    setResetToken(result.resetToken);
    setInfo('');
    setStep('password');
  };

  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (password.length < MIN_PASSWORD_LENGTH || !/[A-Za-z]/.test(password) || !/[0-9]/.test(password)) {
      setError(`Password must be at least ${MIN_PASSWORD_LENGTH} characters and include a letter and a number.`);
      return;
    }
    if (password !== confirmPassword) {
      setError("The passwords don't match.");
      return;
    }
    setIsBusy(true);
    const result = await resetPassword(resetToken, password, confirmPassword);
    setIsBusy(false);
    if (!result.ok) {
      setError(result.error || "We couldn't update your password. Please try again.");
      return;
    }
    setStep('done');
  };

  const errorBox = error && (
    <div className="flex items-start space-x-2 p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs font-semibold text-left">
      <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
      <span>{error}</span>
    </div>
  );

  const submitClass =
    'w-full py-3 px-5 rounded-xl glass-button-primary text-white text-sm font-black shadow-md transition-all cursor-pointer flex items-center justify-center space-x-2 disabled:opacity-50 disabled:cursor-not-allowed active:scale-98';

  const titles: Record<Step, string> = {
    email: 'Forgot Your Password?',
    code: 'Check Your Email',
    password: 'Create a New Password',
    done: 'Password Updated',
  };

  return (
    <div className="min-h-dvh w-full flex items-center justify-center p-4 sm:p-6 bg-gradient-to-br from-slate-50 via-white to-brand-50 relative">
      <div className="w-full max-w-md glass-panel rounded-3xl shadow-xl border border-white/70 p-6 sm:p-8 text-center">
        <div
          className={`w-14 h-14 mx-auto rounded-2xl flex items-center justify-center text-white shadow-lg mb-4 border ${
            step === 'done'
              ? 'bg-gradient-to-tr from-emerald-500 to-green-600 shadow-emerald-500/20 border-emerald-400/40'
              : 'bg-gradient-to-tr from-brand-600 to-brand-800 shadow-brand-500/20 border-brand-400/40'
          }`}
        >
          {step === 'done' ? <CheckCircle2 className="w-7 h-7" /> : step === 'code' ? <Mail className="w-7 h-7" /> : <KeyRound className="w-7 h-7" />}
        </div>
        <h2 className="text-xl font-black text-slate-900">{titles[step]}</h2>

        {isCheckingLink ? (
          <p className="text-xs text-slate-500 mt-4 flex items-center justify-center gap-1.5">
            <Loader2 className="w-3.5 h-3.5 animate-spin" />
            <span>Checking your reset link...</span>
          </p>
        ) : step === 'email' ? (
          <>
            <p className="text-xs text-slate-500 mt-1.5 leading-relaxed">
              Enter the email you registered with. We'll send you a 6-digit code and a reset link.
            </p>
            <form onSubmit={handleSendCode} className="mt-6 space-y-4 text-left">
              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">Registered Email</label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="email"
                    required
                    autoFocus
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="glass-input w-full pl-10 pr-3.5 py-2.5 rounded-xl text-sm text-slate-900 placeholder:text-slate-400 outline-none"
                  />
                </div>
              </div>
              {errorBox}
              <button type="submit" disabled={isBusy} className={submitClass}>
                {isBusy ? <Loader2 className="w-4 h-4 animate-spin" /> : <span>Send Reset Code</span>}
              </button>
            </form>
          </>
        ) : step === 'code' ? (
          <>
            <p className="text-xs text-slate-500 mt-1.5 leading-relaxed">
              {info} Enter the 6-digit code sent to <span className="font-bold text-slate-700">{email}</span>, or tap the
              "Reset my password" link in that email instead.
            </p>
            <form onSubmit={handleVerifyCode} className="mt-6 space-y-4">
              <div className="flex items-center justify-center gap-2">
                {digits.map((d, i) => (
                  <input
                    key={i}
                    ref={(el) => {
                      inputRefs.current[i] = el;
                    }}
                    type="text"
                    inputMode="numeric"
                    autoComplete={i === 0 ? 'one-time-code' : 'off'}
                    maxLength={i === 0 ? 6 : 1}
                    value={d}
                    onChange={(e) => handleDigitChange(i, e.target.value)}
                    onKeyDown={(e) => handleKeyDown(i, e)}
                    className="w-11 h-13 sm:w-12 sm:h-14 text-center text-lg font-black glass-input rounded-xl text-slate-900 outline-none focus:ring-2 focus:ring-brand-500/30"
                  />
                ))}
              </div>
              {errorBox}
              <button type="submit" disabled={isBusy || code.length !== 6} className={submitClass}>
                {isBusy ? <Loader2 className="w-4 h-4 animate-spin" /> : <span>Verify Code</span>}
              </button>
            </form>
            <button
              type="button"
              onClick={() => handleSendCode()}
              disabled={isBusy}
              className="mt-4 text-xs font-bold text-brand-600 hover:underline cursor-pointer disabled:opacity-50"
            >
              Didn't get it? Send a new code
            </button>
          </>
        ) : step === 'password' ? (
          <>
            <p className="text-xs text-slate-500 mt-1.5 leading-relaxed">
              Choose a new password. Your old password will stop working and you'll be signed out everywhere.
            </p>
            <form onSubmit={handleResetPassword} className="mt-6 space-y-3.5 text-left">
              {(['New Password', 'Confirm New Password'] as const).map((label, i) => (
                <div key={label}>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">{label}</label>
                  <div className="relative">
                    <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type={showPassword ? 'text' : 'password'}
                      required
                      minLength={MIN_PASSWORD_LENGTH}
                      autoComplete="new-password"
                      autoFocus={i === 0}
                      value={i === 0 ? password : confirmPassword}
                      onChange={(e) => (i === 0 ? setPassword(e.target.value) : setConfirmPassword(e.target.value))}
                      placeholder={i === 0 ? '8+ characters, letters and numbers' : 'Type it again'}
                      className="glass-input w-full pl-10 pr-10 py-2.5 rounded-xl text-sm text-slate-900 placeholder:text-slate-400 outline-none"
                    />
                    {i === 0 && (
                      <button
                        type="button"
                        onClick={() => setShowPassword((v) => !v)}
                        aria-label={showPassword ? 'Hide passwords' : 'Show passwords'}
                        tabIndex={-1}
                        className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
                      >
                        {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    )}
                  </div>
                </div>
              ))}
              {confirmPassword && password !== confirmPassword && !error && (
                <p className="text-[11px] font-semibold text-amber-600">The passwords don't match yet.</p>
              )}
              {errorBox}
              <button type="submit" disabled={isBusy || !resetToken} className={submitClass}>
                {isBusy ? <Loader2 className="w-4 h-4 animate-spin" /> : <span>Update Password</span>}
              </button>
            </form>
          </>
        ) : (
          <>
            <p className="text-sm text-slate-600 mt-2 leading-relaxed">
              Update successful! Your password has been changed and we've emailed you a confirmation.
            </p>
            <p className="text-xs text-slate-400 mt-3 flex items-center justify-center gap-1.5">
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
              <span>Taking you to sign in...</span>
            </p>
            <button
              type="button"
              onClick={() => onBackToLogin(email || undefined, true)}
              className={`${submitClass} mt-5`}
            >
              Sign In Now
            </button>
          </>
        )}

        {step !== 'done' && (
          <div className="mt-6 pt-4 border-t border-slate-100">
            <button
              type="button"
              onClick={() => onBackToLogin()}
              className="text-[11px] font-bold text-slate-400 hover:text-slate-600 cursor-pointer inline-flex items-center space-x-1.5"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Back to sign in</span>
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
