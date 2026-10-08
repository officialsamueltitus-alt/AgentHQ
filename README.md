# AgentsHQ

Marketplace for shops, homes, barbers and services. This repo is the **static frontend**
(React + Vite). Everything real — accounts, listings, likes, bookings, reviews,
notifications, payments, emails — is handled by the separate **agenthq-backend** service.

## Run locally

```
npm install
cp .env.example .env.local   # then fill in the values
npm run dev
```

## Deploying on Render (Static Site)

- **Build command:** `npm install && npm run build`
- **Publish directory:** `dist`
- **Redirects/Rewrites** (Settings → Redirects/Rewrites): add a rewrite
  **Source** `/*` → **Destination** `/index.html` (Action: *Rewrite*). This makes
  `/terms`, `/privacy-policy`, password-reset links and shared listing links work when
  opened directly (for example from an email).

**Environment variables** (set them, then redeploy — Vite bakes them in at build time):

| Variable | Required | Value |
| --- | --- | --- |
| `VITE_BACKEND_URL` | yes | the backend's URL, e.g. `https://agenthq-backend.onrender.com` |
| `VITE_PAYSTACK_PUBLIC_KEY` | for payments | `pk_live_…` (or `pk_test_…`) — never the secret key |
| `VITE_GOOGLE_CLIENT_ID` | for Google Sign-In | same client ID as the backend's `GOOGLE_CLIENT_ID` |
| `VITE_SUPPORT_WHATSAPP` | optional | support WhatsApp number for Verified accounts' Priority Support |

On the backend, set `ALLOWED_ORIGINS` (and `APP_URL`) to this site's address, then check
`https://<backend>/health` — `"ready": true` means it's fully configured (details: /admin → Password & security → Server setup checks).
