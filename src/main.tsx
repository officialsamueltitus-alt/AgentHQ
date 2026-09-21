import {StrictMode} from 'react';
import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import './index.css';
import { CurrencyProvider } from './utils/currency.tsx';
import { AuthGate, AuthedState } from './components/AuthGate.tsx';
import { LegalPage } from './components/LegalPage.tsx';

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
    return <App authUser={null} onRequireAuth={guestAuthed.requireAuth} onSignOut={() => {}} onAccountDeleted={() => {}} />;
  }

  const loggedInAuthed = authed as Extract<AuthedState, { isGuest: false }>;
  const { user, signOut, onAccountDeleted } = loggedInAuthed;

  return (
    <App
      authUser={{
        uid: user.uid,
        name: user.name || 'AgentHQ User',
        email: user.email || '',
        businessName: user.businessName || '',
      }}
      onRequireAuth={() => {}}
      onSignOut={signOut}
      onAccountDeleted={onAccountDeleted}
    />
  );
}

const pathname = typeof window !== 'undefined' ? window.location.pathname.replace(/\/+$/, '') : '';

const rootElement = createRoot(document.getElementById('root')!);

if (pathname === '/terms') {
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
