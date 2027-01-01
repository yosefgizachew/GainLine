# TrackFuel Auth Dashboard Setup (Live Checklist)

Apply these exact values in **Google Cloud Console** and **Supabase Dashboard** for `https://trackfuel-fit.vercel.app` (project `vuioujqxmwdhragprimr`):

## 1. Google Cloud Console (OAuth 2.0 Web Client)
1. **OAuth consent screen:**
   - User Type: **External**
   - Publishing status: Click **Publish App** (or add your email under **Test users** while in Testing).
   - Authorized domains: `supabase.co`, `vercel.app`
2. **Credentials → OAuth client ID (Web application):**
   - **Authorized JavaScript origins:**
     - `https://trackfuel-fit.vercel.app`
     - `http://localhost:5173`
   - **Authorized redirect URIs:**
     - `https://vuioujqxmwdhragprimr.supabase.co/auth/v1/callback`

## 2. Supabase Dashboard (`vuioujqxmwdhragprimr`)
1. **Authentication → URL Configuration:**
   - **Site URL:** `https://trackfuel-fit.vercel.app`
   - **Redirect URLs:**
     - `https://trackfuel-fit.vercel.app/**`
     - `http://localhost:5173/**`
     - `com.yosef.gainline://auth/callback`
2. **Authentication → Providers → Google:**
   - Toggle **Google Enabled** ON.
   - Paste the Google **Client ID** and **Client Secret**.
3. **Authentication → Settings:**
   - Enable **Automatic linking** (verified emails), **Manual identity linking**, and **MFA (TOTP)**.

## 3. Vercel Environment Variables
In Vercel Project Settings → Environment Variables:
- `PUBLIC_SUPABASE_URL` = `https://vuioujqxmwdhragprimr.supabase.co`
- `PUBLIC_SUPABASE_PUBLISHABLE_KEY` = `sb_publishable_...`

## 4. Verify Live
Open `https://trackfuel-fit.vercel.app/auth/diagnostics` to confirm host, key presence, `redirectTo`, and session state.
