# Deploying TrackFuel (Vercel + Supabase)

## 1. Push to GitHub
```bash
git push -u origin main
```

## 2. Import into Vercel
1. Go to [vercel.com/new](https://vercel.com/new) and import your `TrackFuel` GitHub repository.
2. Framework preset: **SvelteKit** (or leave auto-detected; `vercel.json` sets `buildCommand: "pnpm build"` and `outputDirectory: "build"`).
3. Add the **two required public environment variables** (from Supabase Project Settings → API):
   - `PUBLIC_SUPABASE_URL` = `https://<your-project-ref>.supabase.co`
   - `PUBLIC_SUPABASE_ANON_KEY` = `<your-anon-public-key>`
   *(Never add `SUPABASE_SERVICE_ROLE_KEY` to Vercel client env vars.)*
4. Click **Deploy**.

## 3. Configure Supabase URLs
In **Supabase Dashboard → Authentication → URL Configuration**:
- **Site URL:** `https://your-app.vercel.app`
- **Redirect URLs** (add all of these):
  - `https://your-app.vercel.app/auth/callback`
  - `https://your-app.vercel.app/auth/reset-password`
  - `https://*-*.vercel.app/auth/callback` (Vercel preview deployments)
  - `https://*-*.vercel.app/auth/reset-password`
  - `http://localhost:5173/auth/callback` (local dev)

## 4. Apply Pending Migrations to Hosted Supabase
Run these SQL migrations in order (`supabase/migrations/`) via `supabase db push` or the Supabase SQL Editor:
1. `0001_phase1_schema.sql`
2. `0002_phase3_lifting.sql`
3. `0003_phase4_cardio.sql`
4. `0004_phase5_foods.sql`
5. `0005_training_blocks.sql`
6. `0006_import_aliases.sql`
7. `0007_exercise_identity.sql`
8. `0008_routines_history.sql`
9. `0009_part_a_auth_profiles.sql`
10. `0010_part_c_partial_reps.sql`
11. `0011_part_d_weekly_plan.sql`
12. `0012_part_b_onboarding.sql`

Also deploy the account-deletion Edge Function (see `/docs/auth-setup.md`):
```bash
supabase functions deploy delete-account
```

## 5. Post-Deploy Verification Checklist
- [ ] **Sign up:** Create an email + password account and confirm verification email arrives and redirects to `/auth/callback`.
- [ ] **Sign in with Google:** Click "Continue with Google", complete OAuth, land back in TrackFuel signed in.
- [ ] **Deep links:** Refresh `/workout/history`, `/exercises/barbell-bench-press`, and `/download` directly — no 404.
- [ ] **Install to Home Screen (PWA):** Verify install prompt / "Add to Home Screen" works and opens in standalone mode.
- [ ] **Offline reload:** Toggle Airplane mode / Offline in DevTools and reload — app shell loads from the service worker and reads from IndexedDB.
