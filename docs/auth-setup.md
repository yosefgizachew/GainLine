# TrackFuel Auth & Cloud Setup Guide

Follow these manual dashboard steps to enable Email Verification, Google Sign-In (Web OAuth), Account Linking, TOTP 2FA, Turnstile CAPTCHA, and Account Deletion.

## 1. Environment Variables (`.env`)
```env
PUBLIC_SUPABASE_URL=https://<your-project-ref>.supabase.co
PUBLIC_SUPABASE_ANON_KEY=<your-anon-key>
PUBLIC_TURNSTILE_SITE_KEY=<optional-cloudflare-turnstile-site-key>
```
Never expose `SUPABASE_SERVICE_ROLE_KEY` in `.env` for the client; it is used **only** inside Supabase Edge Functions.

## 2. Google Cloud Console (Web OAuth)
1. Go to **Google Cloud Console → APIs & Services → OAuth consent screen**.
2. Choose **External**, fill in App name (`TrackFuel`), support email, and authorized domain (`supabase.co` + your live Vercel domain, e.g. `trackfuel.vercel.app`).
   - **Publishing status:** While in **Testing**, only emails added under **Test users** can sign in. Click **Publish App** (In production) when ready for public sign-in (only basic `email`/`profile` scopes are used, so no sensitive-scope review is needed).
3. Go to **Credentials → Create Credentials → OAuth client ID → Web application**.
4. Add **Authorized JavaScript origins**:
   - `http://localhost:5173`
   - `http://127.0.0.1:4173`
   - `https://<your-production-domain>`
5. Add **Authorized redirect URI** (exact Supabase callback):
   - `https://<your-project-ref>.supabase.co/auth/v1/callback`
6. Copy the **Client ID** and **Client Secret**.

## 3. Supabase Dashboard Configuration
1. **Authentication → URL Configuration**:
   - **Site URL:** `https://<your-production-domain>` (or `http://127.0.0.1:4173` for local preview)
   - **Redirect URLs:** add:
     - `http://localhost:5173/auth/callback`
     - `http://127.0.0.1:4173/auth/callback`
     - `http://localhost:5173/auth/reset-password`
     - `http://127.0.0.1:4173/auth/reset-password`
     - `https://<your-production-domain>/auth/callback`
     - `https://<your-production-domain>/auth/reset-password`
     - `https://*-*.vercel.app/auth/callback`
     - `https://*-*.vercel.app/auth/reset-password`
2. **Authentication → Providers → Google**:
   - Enable Google, paste **Client ID** and **Client Secret**.
3. **Authentication → Settings**:
   - Enable **Confirm email** (verification required).
   - Enable **Automatic linking** for verified emails + **Manual identity linking** (`linkIdentity`/`unlinkIdentity`).
   - Enable **MFA (TOTP)**.
   - (Optional) Enable **CAPTCHA protection (Cloudflare Turnstile)** and paste your Turnstile secret key.
4. **Authentication → Email Templates**:
   - Paste the HTML templates from `/docs/email-templates/` into Confirm Signup, Magic Link, Reset Password, and Change Email.
5. **Deploy Edge Function (`delete-account`)**:
   ```bash
   supabase functions deploy delete-account
   ```
   Ensure `SUPABASE_SERVICE_ROLE_KEY` is available in Edge Function secrets (auto-injected by Supabase).
