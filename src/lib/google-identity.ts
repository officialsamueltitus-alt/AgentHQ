// Loads Google Identity Services (GIS) — Google's own sign-in widget, used directly with
// your own Google Cloud OAuth Client ID instead of going through Firebase Auth. This is
// what lets the sign-in prompt show your app's real name instead of a Firebase domain.

declare global {
  interface Window {
    google?: {
      accounts: {
        id: {
          initialize: (config: {
            client_id: string;
            callback: (response: { credential: string }) => void;
          }) => void;
          renderButton: (parent: HTMLElement, options: Record<string, unknown>) => void;
          prompt: () => void;
        };
      };
    };
  }
}

const GIS_SCRIPT_URL = 'https://accounts.google.com/gsi/client';
export const GOOGLE_CLIENT_ID = import.meta.env.VITE_GOOGLE_CLIENT_ID || '';

let loadingPromise: Promise<void> | null = null;

function loadGisScript(): Promise<void> {
  if (window.google?.accounts?.id) return Promise.resolve();
  if (loadingPromise) return loadingPromise;

  loadingPromise = new Promise((resolve, reject) => {
    const script = document.createElement('script');
    script.src = GIS_SCRIPT_URL;
    script.async = true;
    script.defer = true;
    script.onload = () => resolve();
    script.onerror = () => reject(new Error('Failed to load Google Sign-In.'));
    document.head.appendChild(script);
  });

  return loadingPromise;
}

export async function renderGoogleButton(
  container: HTMLElement,
  onCredential: (credential: string) => void
): Promise<{ ok: boolean; error?: string }> {
  if (!GOOGLE_CLIENT_ID) {
    return { ok: false, error: 'Google Sign-In is not configured yet — set VITE_GOOGLE_CLIENT_ID.' };
  }

  try {
    await loadGisScript();
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : 'Failed to load Google Sign-In.' };
  }

  if (!window.google?.accounts?.id) {
    return { ok: false, error: 'Google Sign-In failed to initialize.' };
  }

  window.google.accounts.id.initialize({
    client_id: GOOGLE_CLIENT_ID,
    callback: (response) => onCredential(response.credential),
  });

  window.google.accounts.id.renderButton(container, {
    theme: 'outline',
    size: 'large',
    width: container.offsetWidth || 300,
    text: 'continue_with',
    shape: 'pill',
  });

  return { ok: true };
}
