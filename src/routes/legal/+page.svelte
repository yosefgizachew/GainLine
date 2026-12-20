<script lang="ts">
import { resolve } from '$app/paths';
</script>

<div class="space-y-4 py-4">
  <a href={resolve('/auth')} class="text-xs font-semibold text-[var(--accent)]">← Back</a>
  <h1 class="text-xl font-bold tracking-tight">Terms of Use &amp; Privacy Policy</h1>
  <section class="rounded-3xl border border-[var(--border)] bg-[var(--bg-card)] p-4 space-y-2 text-xs text-[var(--text-muted)] leading-relaxed">
    <p><strong class="text-[var(--text)]">Age requirement:</strong> You must be at least 13 years old to use TrackFuel.</p>
    <p><strong class="text-[var(--text)]">Tracking tool, not medical advice:</strong> Calorie, macro, and training recommendations are informational only.</p>
    <p><strong class="text-[var(--text)]">Data &amp; Privacy:</strong> Your nutrition, weight, workout, and health logs belong to you. TrackFuel never sells your data or uses health data for advertising. You can export all data as JSON/CSV or permanently delete your account at any time in Profile.</p>
  </section>
</div>
