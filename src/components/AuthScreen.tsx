import React, { useState, useRef, useEffect } from 'react';
import { Mail, Lock, User as UserIcon, Briefcase, Phone, Smartphone, AlertCircle, Loader2, Eye, EyeOff, CheckCircle2 } from 'lucide-react';
import { signUpWithEmail, signInWithEmail, signInWithGoogleCredential } from '../lib/api';
import { renderGoogleButton } from '../lib/google-identity';
import { LegalModal } from './LegalModal';
import { COUNTRY_CODES } from '../lib/countryCodes';
import { ForgotPasswordScreen } from './ForgotPasswordScreen';

interface AuthScreenProps {
  onAuthSuccess: () => void;
  onCancel?: () => void;
  initialMode?: 'login' | 'signup';
  // Shown above the form, e.g. after a password reset redirected back here.
  initialNotice?: string;
}

export const AuthScreen: React.FC<AuthScreenProps> = ({ onAuthSuccess, onCancel, initialMode = 'login', initialNotice = '' }) => {
  const [showForgotPassword, setShowForgotPassword] = useState(false);
  const [notice, setNotice] = useState(initialNotice);
  const [mode, setMode] = useState<'login' | 'signup'>(initialMode);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [businessName, setBusinessName] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [agreedToTerms, setAgreedToTerms] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [emailExistsDuringSignup, setEmailExistsDuringSignup] = useState(false);
  const [legalModalType, setLegalModalType] = useState<'terms' | 'privacy' | null>(null);
  const [verificationMethod, setVerificationMethod] = useState<'email' | 'sms'>('email');
  const [countryCode, setCountryCode] = useState('+234');
  const [phoneNumber, setPhoneNumber] = useState('');
  const googleButtonRef = useRef<HTMLDivElement>(null);

  const resetFeedback = () => {
    setError('');
    setNotice('');
    setEmailExistsDuringSignup(false);
  };

  // Render Google's own button whenever it's allowed to show (always for login;
  // only after accepting terms for signup).
  const canShowGoogleButton = agreedToTerms;

  useEffect(() => {
    if (!canShowGoogleButton || !googleButtonRef.current) return;
    const container = googleButtonRef.current;
    container.innerHTML = '';
    renderGoogleButton(container, handleGoogleCredential).then((result) => {
      if (!result.ok) setError(result.error || 'Google Sign-In failed to load.');
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [canShowGoogleButton, mode]);

  const friendlyError = (msg?: string): string => {
    if (!msg) return 'Something went wrong. Please try again.';
    return msg;
  };

  const handleEmailSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    resetFeedback();

    if (mode === 'signup' && !agreedToTerms) {
      setError('You must accept the Terms of Service and Privacy Policy to sign up.');
      return;
    }

    if (mode === 'signup' && verificationMethod === 'sms' && !phoneNumber.trim()) {
      setError('Enter your phone number to receive an SMS code.');
      return;
    }

    setIsSubmitting(true);
    try {
      const result =
        mode === 'signup'
          ? await signUpWithEmail({
              name: name.trim(),
              email: email.trim(),
              password,
              businessName: businessName.trim() || undefined,
              verificationMethod,
              phone: phoneNumber.trim() ? `${countryCode}${phoneNumber.trim().replace(/^0+/, '')}` : undefined,
            })
          : await signInWithEmail(email.trim(), password);

      if (!result.ok) {
        if (mode === 'signup' && result.error?.toLowerCase().includes('already exists')) {
          setError('An account with this email already exists — this can happen if a previous attempt actually went through even after showing a timeout error.');
          setEmailExistsDuringSignup(true);
        } else {
          setError(friendlyError(result.error));
        }
        return;
      }
      onAuthSuccess();
    } catch {
      setError('Something went wrong. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleGoogleCredential = async (credential: string) => {
    resetFeedback();
    setIsSubmitting(true);
    try {
      const result = await signInWithGoogleCredential(credential);
      if (!result.ok) {
        setError(friendlyError(result.error));
        return;
      }
      onAuthSuccess();
    } catch {
      setError('Google sign-in failed. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  if (showForgotPassword) {
    return (
      <ForgotPasswordScreen
        initialEmail={email}
        onBackToLogin={(resetEmail, passwordUpdated) => {
          setShowForgotPassword(false);
          setMode('login');
          setPassword('');
          setError('');
          if (resetEmail) setEmail(resetEmail);
          setNotice(passwordUpdated ? 'Password updated successfully — sign in with your new password.' : '');
        }}
      />
    );
  }

  return (
    <div className="min-h-dvh w-full flex items-center justify-center p-4 sm:p-6 bg-gradient-to-br from-slate-50 via-white to-brand-50 relative">
      <div className="w-full max-w-md">
        <div className="flex flex-col items-center text-center mb-6">
          <img src="/logo.png" alt="AgentsHQ" className="h-20 w-auto mb-2" />
          <p className="text-xs text-slate-500 font-medium mt-1">Shops • Homes • Barbers • Services</p>
        </div>

        <div className="glass-panel rounded-3xl shadow-xl border border-white/70 p-6 sm:p-7">
          <div className="glass-card p-1.5 rounded-2xl flex items-center mb-6 border border-white/60">
            <button
              type="button"
              onClick={() => { setMode('login'); resetFeedback(); }}
              className={`flex-1 py-2.5 rounded-xl text-xs font-black transition-all cursor-pointer ${
                mode === 'login' ? 'glass-button !bg-white text-slate-900 shadow-sm' : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              Log In
            </button>
            <button
              type="button"
              onClick={() => { setMode('signup'); resetFeedback(); }}
              className={`flex-1 py-2.5 rounded-xl text-xs font-black transition-all cursor-pointer ${
                mode === 'signup' ? 'glass-button-primary text-white shadow-md' : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              Sign Up
            </button>
          </div>

          {notice && (
            <div className="flex items-start space-x-2 p-3 mb-4 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs font-semibold">
              <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{notice}</span>
            </div>
          )}

          <form onSubmit={handleEmailSubmit} className="space-y-3.5">
            {mode === 'signup' && (
              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">Full Name</label>
                <div className="relative">
                  <UserIcon className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Your full name"
                    className="glass-input w-full pl-10 pr-3.5 py-2.5 rounded-xl text-sm text-slate-900 placeholder:text-slate-400 outline-none"
                  />
                </div>
              </div>
            )}

            <div>
              <label className="block text-[11px] font-bold text-slate-700 mb-1">Email Address</label>
              <div className="relative">
                <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="glass-input w-full pl-10 pr-3.5 py-2.5 rounded-xl text-sm text-slate-900 placeholder:text-slate-400 outline-none"
                />
              </div>
            </div>

            {mode === 'signup' && (
              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">
                  Business Name <span className="text-slate-400 font-medium">(Optional)</span>
                </label>
                <div className="relative">
                  <Briefcase className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={businessName}
                    onChange={(e) => setBusinessName(e.target.value)}
                    placeholder="Your shop or agency name"
                    className="glass-input w-full pl-10 pr-3.5 py-2.5 rounded-xl text-sm text-slate-900 placeholder:text-slate-400 outline-none"
                  />
                </div>
              </div>
            )}

            {mode === 'signup' && (
              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1.5">Verify my account via</label>
                <div className="glass-card p-1 rounded-xl flex items-center border border-white/60">
                  <button
                    type="button"
                    onClick={() => setVerificationMethod('email')}
                    className={`flex-1 py-2 rounded-lg text-[11px] font-black transition-all cursor-pointer flex items-center justify-center space-x-1.5 ${
                      verificationMethod === 'email' ? 'glass-button !bg-white text-slate-900 shadow-sm' : 'text-slate-500 hover:text-slate-800'
                    }`}
                  >
                    <Mail className="w-3.5 h-3.5" />
                    <span>Email</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setVerificationMethod('sms')}
                    className={`flex-1 py-2 rounded-lg text-[11px] font-black transition-all cursor-pointer flex items-center justify-center space-x-1.5 ${
                      verificationMethod === 'sms' ? 'glass-button !bg-white text-slate-900 shadow-sm' : 'text-slate-500 hover:text-slate-800'
                    }`}
                  >
                    <Smartphone className="w-3.5 h-3.5" />
                    <span>SMS</span>
                  </button>
                </div>
              </div>
            )}

            {mode === 'signup' && verificationMethod === 'sms' && (
              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">Phone Number</label>
                <div className="flex gap-2">
                  <select
                    value={countryCode}
                    onChange={(e) => setCountryCode(e.target.value)}
                    className="glass-input px-2.5 py-2.5 rounded-xl text-sm text-slate-900 outline-none shrink-0 max-w-[110px]"
                  >
                    {COUNTRY_CODES.map((c, i) => (
                      <option key={`${c.code}-${i}`} value={c.code}>
                        {c.flag} {c.code}
                      </option>
                    ))}
                  </select>
                  <div className="relative flex-1">
                    <Phone className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="tel"
                      value={phoneNumber}
                      onChange={(e) => setPhoneNumber(e.target.value.replace(/[^0-9]/g, ''))}
                      placeholder="8012345678"
                      className="glass-input w-full pl-10 pr-3.5 py-2.5 rounded-xl text-sm text-slate-900 placeholder:text-slate-400 outline-none"
                    />
                  </div>
                </div>
                <p className="text-[10px] text-slate-400 mt-1">
                  We'll text a code to {countryCode}{phoneNumber.replace(/^0+/, '') || '••••••••'}
                </p>
              </div>
            )}

            <div>
              <label className="block text-[11px] font-bold text-slate-700 mb-1">Password</label>
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  minLength={mode === 'signup' ? 8 : undefined}
                  maxLength={128}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder={mode === 'signup' ? '8+ characters, letters and numbers' : 'Your password'}
                  className="glass-input w-full pl-10 pr-10 py-2.5 rounded-xl text-sm text-slate-900 placeholder:text-slate-400 outline-none"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  tabIndex={-1}
                  className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
              {mode === 'login' && (
                <div className="flex justify-end mt-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      resetFeedback();
                      setShowForgotPassword(true);
                    }}
                    className="text-[11px] font-bold text-brand-600 hover:underline cursor-pointer"
                  >
                    Forgot password?
                  </button>
                </div>
              )}
            </div>

            <label className="flex items-start space-x-2.5 cursor-pointer pt-1">
              <input
                type="checkbox"
                checked={agreedToTerms}
                onChange={(e) => setAgreedToTerms(e.target.checked)}
                className="mt-0.5 w-4 h-4 rounded border-slate-300 text-brand-600 focus:ring-brand-500/30 cursor-pointer shrink-0"
              />
              <span className="text-[11px] text-slate-600 leading-relaxed">
                I agree to AgentsHQ's{' '}
                <button
                  type="button"
                  onClick={(e) => { e.preventDefault(); setLegalModalType('terms'); }}
                  className="font-bold text-brand-600 hover:underline cursor-pointer"
                >
                  Terms of Service
                </button>{' '}
                and{' '}
                <button
                  type="button"
                  onClick={(e) => { e.preventDefault(); setLegalModalType('privacy'); }}
                  className="font-bold text-brand-600 hover:underline cursor-pointer"
                >
                  Privacy Policy
                </button>
              </span>
            </label>

            {error && (
              <div className="flex items-start space-x-2 p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs font-semibold">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{error}</span>
              </div>
            )}

            {emailExistsDuringSignup && (
              <button
                type="button"
                onClick={() => {
                  setMode('login');
                  resetFeedback();
                }}
                className="w-full py-2.5 px-4 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-black transition-colors cursor-pointer"
              >
                Log In With This Email Instead
              </button>
            )}

            <button
              type="submit"
              disabled={isSubmitting || (mode === 'signup' && !agreedToTerms)}
              className="w-full py-3 px-5 rounded-xl glass-button-primary text-white text-sm font-black shadow-md transition-all cursor-pointer flex items-center justify-center space-x-2 disabled:opacity-50 disabled:cursor-not-allowed active:scale-98"
            >
              {isSubmitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <span>{mode === 'signup' ? 'Create Account' : 'Log In'}</span>}
            </button>
          </form>

          <div className="flex items-center space-x-3 my-5">
            <div className="flex-1 h-px bg-slate-200" />
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Or</span>
            <div className="flex-1 h-px bg-slate-200" />
          </div>

          {canShowGoogleButton ? (
            <div ref={googleButtonRef} className="w-full flex justify-center min-h-[44px]" />
          ) : (
            <p className="text-[11px] text-slate-500 text-center bg-slate-50 border border-slate-200 rounded-xl py-3 px-4">
              Accept the Terms above to continue with Google
            </p>
          )}
        </div>

        {onCancel && (
          <button
            type="button"
            onClick={onCancel}
            className="w-full text-center text-xs font-bold text-slate-400 hover:text-slate-600 mt-5 cursor-pointer"
          >
            Continue browsing without an account
          </button>
        )}
      </div>

      <LegalModal
        isOpen={legalModalType !== null}
        onClose={() => setLegalModalType(null)}
        type={legalModalType || 'terms'}
        zIndex="z-[95]"
      />
    </div>
  );
};
