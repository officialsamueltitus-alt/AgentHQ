import {StrictMode} from 'react';
import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import './index.css';
import './theme-dark.css';
import { CurrencyProvider } from './utils/currency.tsx';
import { AuthGate, AuthedState } from './components/AuthGate.tsx';
import { LegalPage } from './components/LegalPage.tsx';
import { ForgotPasswordScreen } from './components/ForgotPasswordScreen.tsx';
import { clearLegacyLocalData } from './lib/accountStorage.ts';

clearLegacyLocalData();

// Global button click red light flash effect on all site pages
if (typeof document !== 'undefined') {
  document.addEventListener('pointerdown', (e) => {
    const target = (e.target as HTMLElement)?.closest('button, [role="button"], a.cursor-pointer, .glass-button, .glass-button-primary, .glass-button-secondary');
    if (target && target instanceof HTMLElement) {
      target.classList.remove('red-light-flash');
      // Trigger DOM reflow so animation replays on every click
      void target.offsetWidth;
      target.classList.add('red-light-flash');
      setTimeout(() => {
        target.classList.remove('red-light-flash');
      }, 550);
    }
  });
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

// "Reset my password" link from the email: /?reset=<token>. The token is removed from
// the address bar right away so it isn't left in browser history.
const resetToken = typeof window !== 'undefined' ? new URLSearchParams(window.location.search).get('reset') : null;
if (resetToken) {
  window.history.replaceState({}, '', window.location.pathname);
}

if (resetToken) {
  rootElement.render(
    <StrictMode>
      <ForgotPasswordScreen
        linkToken={resetToken}
        onBackToLogin={(_email, passwordUpdated) => window.location.replace(`/?login=${passwordUpdated ? 'reset' : '1'}`)}
      />
    </StrictMode>,
  );
} else if (pathname === '/terms') {
  rootElement.render(
    <StrictMode>
      <LegalPage type="terms" />
    </StrictMode>,
  );
} else if (pathname === '/privacy-policy') {
  rootElement.render(
    <StrictMode>
      <LegalPage type="privacy" />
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
