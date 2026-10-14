import React, { useEffect, useState, lazy, Suspense } from 'react';
import { Loader2 } from 'lucide-react';
import { getToken, getCurrentUser, signOut, UserRecord } from '../lib/api';
// Sign-in screens load on demand — most visitors browse the feed first.
const AuthScreen = lazy(() => import('./AuthScreen').then((m) => ({ default: m.AuthScreen })));
const OtpScreen = lazy(() => import('./OtpScreen').then((m) => ({ default: m.OtpScreen })));
const screenFallback = (
  <div className="min-h-dvh w-full flex items-center justify-center">
    <Loader2 className="w-8 h-8 text-brand-600 animate-spin" />
  </div>
);

export type AuthedState =
  | { isGuest: true; requireAuth: () => void }
  | {
      isGuest: false;
      user: UserRecord;
      signOut: () => void;
      onAccountDeleted: () => void;
      refreshUser: () => void;
    };

interface AuthGateProps {
  children: (authed: AuthedState) => React.ReactNode;
}

export const AuthGate: React.FC<AuthGateProps> = ({ children }) => {
  const [loading, setLoading] = useState(true);
  const [user, setUser] = useState<UserRecord | null>(null);
  // Set whenever the auth screen should be forced open instead of falling back to guest
  // browsing — a guest tried a gated action (mode 'login'), someone just logged out
  // (mode 'login'), or an account was just deleted (mode 'signup').
  // A password reset done from the emailed link lands back here with ?login=reset.
  const [forcedAuthMode, setForcedAuthMode] = useState<'login' | 'signup' | null>(() =>
    typeof window !== 'undefined' && new URLSearchParams(window.location.search).get('login') ? 'login' : null
  );
  const [authNotice] = useState(() => {
    if (typeof window === 'undefined') return '';
    const params = new URLSearchParams(window.location.search);
    const value = params.get('login');
    if (!value) return '';
    params.delete('login');
    const query = params.toString();
    window.history.replaceState({}, '', `${window.location.pathname}${query ? `?${query}` : ''}${window.location.hash}`);
    return value === 'reset' ? 'Password updated successfully — sign in with your new password.' : '';
  });

  const loadUser = async () => {
    const result = await getCurrentUser();
    if (result.ok && result.user) {
      setUser(result.user);
    } else {
      setUser(null);
    }
  };

  useEffect(() => {
    (async () => {
      if (getToken()) {
        await loadUser();
      }
      setLoading(false);
    })();
  }, []);

  const handleAuthSuccess = async () => {
    await loadUser();
    setForcedAuthMode(null);
  };

  // Logging out: go straight to the sign-in screen (not guest browsing).
  const handleSignOut = () => {
    signOut();
    setUser(null);
    setForcedAuthMode('login');
  };

  // Account deleted: the token is already cleared by the delete-account API call itself —
  // go straight to the sign-up screen so they can create a new account immediately.
  const handleAccountDeleted = () => {
    setUser(null);
    setForcedAuthMode('signup');
  };

  if (loading) {
    return (
      <div className="min-h-dvh w-full flex items-center justify-center bg-gradient-to-br from-slate-50 via-white to-brand-50">
        <Loader2 className="w-8 h-8 text-brand-600 animate-spin" />
      </div>
    );
  }

  // Not logged in: browse as a guest, unless a gated action, a logout, or an account
  // deletion asked for the auth screen.
  if (!user) {
    if (forcedAuthMode) {
      return (
        <Suspense fallback={screenFallback}>
        <AuthScreen
          initialMode={forcedAuthMode}
          initialNotice={authNotice}
          onAuthSuccess={handleAuthSuccess}
          onCancel={() => setForcedAuthMode(null)}
        />
        </Suspense>
      );
    }
    return <>{children({ isGuest: true, requireAuth: () => setForcedAuthMode('login') })}</>;
  }

  // Only email/password sign-ups need OTP verification — Google accounts are pre-verified.
  const needsOtp = user.authProvider === 'password' && !user.verified;

  if (needsOtp) {
    return (
      <Suspense fallback={screenFallback}>
        <OtpScreen email={user.email} phone={user.phone} method={user.verificationMethod} onVerified={loadUser} onSignedOut={handleSignOut} />
      </Suspense>
    );
  }

  return (
    <>
      {children({
        isGuest: false,
        user,
        signOut: handleSignOut,
        onAccountDeleted: handleAccountDeleted,
        refreshUser: loadUser,
      })}
    </>
  );
};
