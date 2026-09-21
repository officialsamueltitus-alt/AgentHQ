import React, { useEffect, useState } from 'react';
import { Loader2 } from 'lucide-react';
import { getToken, getCurrentUser, signOut, UserRecord } from '../lib/api';
import { AuthScreen } from './AuthScreen';
import { OtpScreen } from './OtpScreen';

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
  const [forcedAuthMode, setForcedAuthMode] = useState<'login' | 'signup' | null>(null);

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
      <div className="min-h-dvh w-full flex items-center justify-center bg-gradient-to-br from-slate-50 via-white to-red-50">
        <Loader2 className="w-8 h-8 text-red-600 animate-spin" />
      </div>
    );
  }

  // Not logged in: browse as a guest, unless a gated action, a logout, or an account
  // deletion asked for the auth screen.
  if (!user) {
    if (forcedAuthMode) {
      return (
        <AuthScreen
          initialMode={forcedAuthMode}
          onAuthSuccess={handleAuthSuccess}
          onCancel={() => setForcedAuthMode(null)}
        />
      );
    }
    return <>{children({ isGuest: true, requireAuth: () => setForcedAuthMode('login') })}</>;
  }

  // Only email/password sign-ups need OTP verification — Google accounts are pre-verified.
  const needsOtp = user.authProvider === 'password' && !user.verified;

  if (needsOtp) {
    return (
      <OtpScreen email={user.email} phone={user.phone} method={user.verificationMethod} onVerified={loadUser} onSignedOut={handleSignOut} />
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
