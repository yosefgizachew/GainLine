<script lang="ts">
  import { resolve } from '$app/paths';
  import { APP_NAME } from '#lib/brand';
</script>

<div class="mx-auto max-w-lg py-6 space-y-5">
  <div class="flex items-center justify-between">
    <h1 class="text-xl font-bold tracking-tight">{APP_NAME} — Legal &amp; Privacy</h1>
    <a href={resolve('/')} class="text-xs font-semibold text-[var(--accent)] underline">Back</a>
  </div>

  <div class="rounded-2xl border border-amber-500/40 bg-amber-500/10 px-4 py-3 text-xs text-amber-200">
    <strong>Draft Template Notice:</strong> These Terms of Service and Privacy Policy are generic placeholders and must be reviewed by a qualified lawyer before commercial launch.
  </div>

  <section class="rounded-3xl border border-[var(--border)] bg-[var(--bg-card)] p-4 space-y-2 text-xs text-[var(--text-muted)] leading-relaxed">
    <h2 class="text-sm font-semibold text-[var(--text)]">Terms of Service</h2>
    <p>
      {APP_NAME} is provided as a personal fitness, nutrition, and workout tracking tool. Nutrition targets, estimated energy expenditure, and training suggestions are informational only and are not medical, nutritional, or clinical advice.
    </p>
    <p>
      You retain full ownership of all logs, custom foods, routines, and workouts you enter. You are responsible for keeping your account credentials secure.
    </p>
  </section>

  <section class="rounded-3xl border border-[var(--border)] bg-[var(--bg-card)] p-4 space-y-2 text-xs text-[var(--text-muted)] leading-relaxed">
    <h2 class="text-sm font-semibold text-[var(--text)]">Privacy Policy (GDPR-Friendly)</h2>
    <p>
      {APP_NAME} stores only the account details (email, optional display name/avatar) and fitness/nutrition logs you choose to record. Data is cached locally in IndexedDB for offline use and synced to your private Supabase account protected by Row Level Security.
    </p>
    <p>
      <strong>Your rights:</strong> You can export all of your data in JSON or CSV format at any time, and you can permanently delete your account and all associated server rows and storage objects from Profile → Account → Delete Account.
    </p>
    <p>
      Barcode and food searches sent to Open Food Facts do not include your identity or personal health logs.
    </p>
  </section>
</div>
