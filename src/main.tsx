import {StrictMode, lazy, Suspense} from 'react';
import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import './index.css';
import './theme-dark.css';
import { CurrencyProvider } from './utils/currency.tsx';
import { AuthGate, AuthedState } from './components/AuthGate.tsx';
const LegalPage = lazy(() => import('./components/LegalPage.tsx').then((m) => ({ default: m.LegalPage })));
const ForgotPasswordScreen = lazy(() => import('./components/ForgotPasswordScreen.tsx').then((m) => ({ default: m.ForgotPasswordScreen })));
const AdminApp = lazy(() => import('./admin/AdminApp.tsx'));
import { clearLegacyLocalData } from './lib/accountStorage.ts';
import { initMotion } from './lib/motion.ts';
import { LegalHost } from './components/LegalModal.tsx';

clearLegacyLocalData();

// Production: nothing is printed to the browser console — not by the app, nor by any library.
if (import.meta.env.PROD) {
  const noop = () => {};
  for (const m of ['log', 'info', 'debug', 'warn', 'error', 'trace', 'table', 'dir', 'dirxml', 'group', 'groupCollapsed', 'groupEnd', 'time', 'timeEnd', 'timeLog', 'count', 'assert'] as const) {
    try {
      (console as unknown as Record<string, unknown>)[m] = noop;
    } catch {
      // some browsers make console read-only; nothing else to do
    }
  }
}

// Never run inside another site's frame (clickjacking: a hidden AgentsHQ page under someone
// else's buttons). Static hosts can't always send X-Frame-Options, so the page checks itself.
const framed = (() => {
  try {
    return window.top !== window.self;
  } catch {
    return true;
  }
})();
if (framed) {
  try {
    window.top!.location.href = window.location.href;
  } catch {
    // cross-origin parent won't let us navigate it; we just don't render below
  }
}

// Lime ring around buttons when tapped (one listener for the whole site). The class is
// re-added on the next animation frame instead of forcing a layout, so taps stay cheap.
if (typeof document !== 'undefined') {
  document.addEventListener(
    'pointerdown',
    (e) => {
      const target = (e.target as HTMLElement)?.closest('button, [role="button"], a.cursor-pointer, .glass-button, .glass-button-primary, .glass-button-secondary');
      if (!(target instanceof HTMLElement)) return;
      target.classList.remove('btn-clicked-flash');
      requestAnimationFrame(() => {
        target.classList.add('btn-clicked-flash');
        setTimeout(() => target.classList.remove('btn-clicked-flash'), 550);
      });
    },
    { passive: true }
  );
}

function AppWithAuth({ authed }: { authed: AuthedState }) {
  if (authed.isGuest === true) {
    const guestAuthed = authed as Extract<AuthedState, { isGuest: true }>;
    return <App key="guest" authUser={null} onRequireAuth={guestAuthed.requireAuth} onSignOut={() => {}} onAccountDeleted={() => {}} />;
  }

  const loggedInAuthed = authed as Extract<AuthedState, { isGuest: false }>;
  const { user, signOut, onAccountDeleted } = loggedInAuthed;

  return (
    // Keyed by account so switching accounts starts a fresh App with only that
    // account's profile and notifications.
    <App
      key={user.uid}
      authUser={{
        uid: user.uid,
        name: user.name || 'AgentsHQ User',
        email: user.email || '',
        businessName: user.businessName || '',
        emailNotifications: user.emailNotifications,
        profile: user.profile,
      }}
      onRequireAuth={() => {}}
      onSignOut={signOut}
      onAccountDeleted={onAccountDeleted}
    />
  );
}

const pathname = typeof window !== 'undefined' ? window.location.pathname.replace(/\/+$/, '') : '';

const rootElement = createRoot(document.getElementById('root')!);
if (!framed) initMotion();
// Terms, Privacy and Refund links anywhere on the site open the policy in a pop-up (the full
// pages at /terms, /privacy-policy and /refund-policy keep working for direct visits).
if (!framed && !['/terms', '/privacy-policy', '/refund-policy'].includes(pathname)) {
  const host = document.createElement('div');
  host.id = 'legal-host';
  document.body.appendChild(host);
  createRoot(host).render(<LegalHost />);
}
if (framed) throw new Error('AgentsHQ cannot be displayed inside another site.');

// "Reset my password" link from the email: /?reset=<token>. The token is removed from
// the address bar right away so it isn't left in browser history.
const resetToken = typeof window !== 'undefined' ? new URLSearchParams(window.location.search).get('reset') : null;
if (resetToken) {
  window.history.replaceState({}, '', window.location.pathname);
}

if (resetToken) {
  rootElement.render(
    <StrictMode>
      <Suspense fallback={null}>
      <ForgotPasswordScreen
        linkToken={resetToken}
        onBackToLogin={(_email, passwordUpdated) => window.location.replace(`/?login=${passwordUpdated ? 'reset' : '1'}`)}
      />
      </Suspense>
    </StrictMode>,
  );
} else if (pathname === '/terms') {
  rootElement.render(
    <StrictMode>
      <Suspense fallback={null}><LegalPage type="terms" /></Suspense>
    </StrictMode>,
  );
} else if (pathname === '/admin') {
  // Owner control panel: its own password and session, separate from user accounts.
  rootElement.render(
    <StrictMode>
      <Suspense fallback={null}><AdminApp /></Suspense>
    </StrictMode>,
  );
} else if (pathname === '/refund-policy') {
  rootElement.render(
    <StrictMode>
      <Suspense fallback={null}><LegalPage type="refund" /></Suspense>
    </StrictMode>,
  );
} else if (pathname === '/privacy-policy') {
  rootElement.render(
    <StrictMode>
      <Suspense fallback={null}><LegalPage type="privacy" /></Suspense>
    </StrictMode>,
  );
} else {
  rootElement.render(
    <StrictMode>
      <CurrencyProvider>
        <AuthGate>{(authed) => <AppWithAuth authed={authed} />}</AuthGate>
      </CurrencyProvider>
    </StrictMode>,
  );
}
