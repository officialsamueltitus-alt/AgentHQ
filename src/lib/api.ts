// Custom auth client — talks directly to the AgentHQ backend. Firebase is no longer
// touched from the frontend at all; it's used purely as the backend's database.

export const BACKEND_URL = import.meta.env.VITE_BACKEND_URL || '';
const TOKEN_KEY = 'agenthq_session_token';

export interface UserRecord {
  uid: string;
  name: string;
  email: string;
  phone?: string;
  businessName?: string;
  verified: boolean;
  verificationMethod?: 'email' | 'sms';
  authProvider: 'password' | 'google';
  emailNotifications?: boolean;
}

export function getToken(): string | null {
  try {
    return localStorage.getItem(TOKEN_KEY);
  } catch {
    return null;
  }
}

function setToken(token: string) {
  try {
    localStorage.setItem(TOKEN_KEY, token);
  } catch {
    // ignore
  }
}

export function clearToken() {
  try {
    localStorage.removeItem(TOKEN_KEY);
  } catch {
    // ignore
  }
}

async function apiCall(
  path: string,
  options: { method?: string; body?: Record<string, unknown>; auth?: boolean } = {},
  timeoutMs = 60000
) {
  if (!BACKEND_URL) {
    return { ok: false, error: 'Backend is not configured yet. Set VITE_BACKEND_URL to enable this.' };
  }

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), timeoutMs);

  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  if (options.auth !== false) {
    const token = getToken();
    if (token) headers.Authorization = `Bearer ${token}`;
  }

  try {
    const res = await fetch(`${BACKEND_URL}${path}`, {
      method: options.method || (options.body ? 'POST' : 'GET'),
      headers,
      body: options.body ? JSON.stringify(options.body) : undefined,
      signal: controller.signal,
    });
    clearTimeout(timeoutId);
    const data = await res.json().catch(() => ({}));
    return { ok: res.ok, ...data };
  } catch (err) {
    clearTimeout(timeoutId);
    if (err instanceof DOMException && err.name === 'AbortError') {
      return {
        ok: false,
        error: 'The server took too long to respond. If your backend is on Render\'s free tier, it may be waking up from sleep — please try again in a moment.',
      };
    }
    return { ok: false, error: 'Could not reach the backend. Check that VITE_BACKEND_URL is set correctly and the backend service is running.' };
  }
}

export interface SignUpDetails {
  name: string;
  email: string;
  phone?: string;
  password: string;
  businessName?: string;
  verificationMethod: 'email' | 'sms';
}

export async function signUpWithEmail(details: SignUpDetails) {
  const result = await apiCall('/api/auth/signup', { body: { ...details }, auth: false });
  if (result.ok && result.token) setToken(result.token);
  return result;
}

export async function signInWithEmail(email: string, password: string) {
  const result = await apiCall('/api/auth/login', { body: { email, password }, auth: false });
  if (result.ok && result.token) setToken(result.token);
  return result;
}

export async function signInWithGoogleCredential(credential: string) {
  const result = await apiCall('/api/auth/google', { body: { credential }, auth: false });
  if (result.ok && result.token) setToken(result.token);
  return result;
}

export async function sendOtp(method?: 'sms' | 'email') {
  return apiCall('/api/auth/otp/send', { body: method ? { method } : {} });
}

export async function verifyOtp(code: string) {
  return apiCall('/api/auth/otp/verify', { body: { code } });
}

export async function getCurrentUser(): Promise<{ ok: boolean; user?: UserRecord; error?: string }> {
  if (!getToken()) return { ok: false, error: 'Not signed in.' };
  return apiCall('/api/auth/me', { method: 'GET' });
}

export function signOut() {
  // Tell the backend first (it emails a sign-out notice). apiCall reads the token
  // synchronously, so clearing it right after is safe; the request is best-effort.
  if (getToken()) {
    apiCall('/api/auth/logout', { body: {} }, 15000).catch(() => {});
  }
  clearToken();
}

export async function deleteAccount() {
  const result = await apiCall('/api/auth/delete-account', { body: {} });
  if (result.ok) clearToken();
  return result;
}

export async function notifyByEmail(payload: { title: string; message: string; category?: string }) {
  try {
    await apiCall('/api/notify/activity', { body: payload });
  } catch {
    // best-effort — never blocks the UI
  }
}

export type OwnerEvent = 'like' | 'booking' | 'review' | 'share' | 'contact';

// Emails ANOTHER account (a listing or profile owner) about something the signed-in user
// did. The backend builds the email from a fixed template for the event.
export async function notifyOwner(payload: { ownerUid: string; event: OwnerEvent; listingTitle?: string; rating?: number }) {
  try {
    await apiCall('/api/notify/owner', { body: payload });
  } catch {
    // best-effort — never blocks the UI
  }
}

export async function setEmailNotificationPreference(enabled: boolean) {
  try {
    await apiCall('/api/notify/preferences', { body: { emailNotifications: enabled } });
  } catch {
    // best-effort
  }
}

// --- Password reset (no session needed) ---

export async function requestPasswordReset(email: string): Promise<{ ok: boolean; message?: string; error?: string }> {
  return apiCall('/api/auth/password/forgot', { body: { email }, auth: false });
}

export async function verifyPasswordReset(
  details: { email: string; code: string } | { token: string }
): Promise<{ ok: boolean; resetToken?: string; error?: string }> {
  return apiCall('/api/auth/password/verify', { body: details, auth: false });
}

export async function resetPassword(resetToken: string, password: string, confirmPassword: string): Promise<{ ok: boolean; error?: string }> {
  const result = await apiCall('/api/auth/password/reset', { body: { resetToken, password, confirmPassword }, auth: false });
  // The backend signs out every session on a password change — drop ours too.
  if (result.ok) clearToken();
  return result;
}

export async function verifyPaystackPayment(reference: string) {
  return apiCall('/api/paystack/verify', { body: { reference } });
}

export interface WalletTransaction {
  id: string;
  type: 'credit' | 'debit';
  amount: number;
  reason: string;
  postTitle?: string;
  createdAt: number;
}

export async function getWallet(): Promise<{ ok: boolean; balance?: number; transactions?: WalletTransaction[]; error?: string }> {
  return apiCall('/api/wallet', { method: 'GET' });
}

export async function earnForPost(postId: string, postTitle: string) {
  return apiCall('/api/wallet/earn-for-post', { body: { postId, postTitle } });
}

export async function requestWithdrawal(): Promise<{ ok: boolean; paused?: boolean; error?: string }> {
  return apiCall('/api/wallet/withdraw', { body: {} });
}
