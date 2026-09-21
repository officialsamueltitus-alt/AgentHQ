// Thin wrapper around Paystack's Inline (Popup) checkout SDK.
//
// This app is a static frontend with no backend, so we use Paystack's client-side
// Inline checkout (loaded from js.paystack.co) rather than the server-initialized
// Standard/redirect flow, which needs a secret key on a server. Inline still opens
// the real Paystack payment interface for the user to pay in — it just doesn't
// require us to run a backend to generate the checkout session.
//
// Set VITE_PAYSTACK_PUBLIC_KEY in Render's environment variables with your Paystack
// PUBLIC key (starts with pk_). Never put your SECRET key (sk_...) in this app —
// it's client-side code and would be exposed to every visitor.

declare global {
  interface Window {
    PaystackPop?: {
      setup: (config: Record<string, unknown>) => { openIframe: () => void };
    };
  }
}

const PAYSTACK_SCRIPT_URL = 'https://js.paystack.co/v1/inline.js';
const PAYSTACK_PUBLIC_KEY = import.meta.env.VITE_PAYSTACK_PUBLIC_KEY || '';

let scriptLoadingPromise: Promise<void> | null = null;

function loadPaystackScript(): Promise<void> {
  if (window.PaystackPop) return Promise.resolve();
  if (scriptLoadingPromise) return scriptLoadingPromise;

  scriptLoadingPromise = new Promise((resolve, reject) => {
    const existing = document.querySelector(`script[src="${PAYSTACK_SCRIPT_URL}"]`);
    if (existing) {
      existing.addEventListener('load', () => resolve());
      existing.addEventListener('error', () => reject(new Error('Failed to load Paystack checkout.')));
      return;
    }
    const script = document.createElement('script');
    script.src = PAYSTACK_SCRIPT_URL;
    script.async = true;
    script.onload = () => resolve();
    script.onerror = () => reject(new Error('Failed to load Paystack checkout. Check your connection and try again.'));
    document.body.appendChild(script);
  });

  return scriptLoadingPromise;
}

export interface PaystackChargeOptions {
  email: string;
  amountNaira: number;
  reference?: string;
  metadata?: Record<string, unknown>;
  onSuccess: (reference: string) => void;
  onClose?: () => void;
  onError?: (message: string) => void;
}

export async function payWithPaystack(options: PaystackChargeOptions): Promise<void> {
  if (!PAYSTACK_PUBLIC_KEY) {
    options.onError?.(
      'Payments are not set up yet — add VITE_PAYSTACK_PUBLIC_KEY in your Render environment variables.'
    );
    return;
  }

  try {
    await loadPaystackScript();
  } catch (err) {
    options.onError?.(err instanceof Error ? err.message : 'Failed to load the payment gateway.');
    return;
  }

  if (!window.PaystackPop) {
    options.onError?.('Payment gateway failed to initialize. Please try again.');
    return;
  }

  const handler = window.PaystackPop.setup({
    key: PAYSTACK_PUBLIC_KEY,
    email: options.email,
    amount: Math.round(options.amountNaira * 100), // Paystack expects kobo
    currency: 'NGN',
    ref: options.reference || `agenthq-${Date.now()}-${Math.floor(Math.random() * 100000)}`,
    metadata: options.metadata || {},
    callback: (response: { reference: string }) => {
      options.onSuccess(response.reference);
    },
    onClose: () => {
      options.onClose?.();
    },
  });

  handler.openIframe();
}
