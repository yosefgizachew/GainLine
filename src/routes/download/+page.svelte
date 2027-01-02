<script lang="ts">
  import { onMount } from 'svelte';
  import { resolve } from '$app/paths';
  import { APK_DOWNLOAD_URL, APP_NAME } from '#lib/brand';
  import { pwaInstall } from '#lib/pwa/install.svelte';
  import type { VersionManifest } from '#lib/update/versionCheck';
  import Icon from '../../components/Icon.svelte';

  type DetectedOs = 'android' | 'ios' | 'desktop';
  let os = $state<DetectedOs>('desktop');
  let meta = $state<VersionManifest>({
    latestVersion: '0.1.0',
    minSupportedVersion: '0.1.0',
    downloadUrl: APK_DOWNLOAD_URL,
    sha256: 'pending-first-release',
    sizeBytes: 0,
    releaseNotes: '',
  });

  onMount(async () => {
    const ua = navigator.userAgent.toLowerCase();
    if (/android/.test(ua)) os = 'android';
    else if (/iphone|ipad|ipod/.test(ua)) os = 'ios';
    else os = 'desktop';

    try {
      const res = await fetch('/version.json', { cache: 'no-store' });
      if (res.ok) {
        meta = (await res.json()) as VersionManifest;
      }
    } catch {
      // Offline fallback
    }
  });

  const sizeLabel = $derived(
    meta.sizeBytes && meta.sizeBytes > 0
      ? `${(meta.sizeBytes / (1024 * 1024)).toFixed(1)} MB`
      : 'Release APK',
  );
</script>

<div class="max-w-md mx-auto space-y-5 pb-12">
  <header class="flex items-center justify-between">
    <div>
      <p class="text-[11px] uppercase tracking-wider text-[var(--accent)] font-semibold">Direct App Download</p>
      <h1 class="text-2xl font-bold tracking-tight">Get {APP_NAME}</h1>
    </div>
    <a href={resolve('/')} class="h-10 px-3 rounded-xl border border-[var(--border)] bg-[var(--bg-card)] text-xs font-semibold inline-flex items-center">
      Open Web App
    </a>
  </header>

  {#if pwaInstall.canInstall}
    <section class="rounded-3xl border border-[var(--accent)]/40 bg-[var(--accent-soft)] p-4 flex items-center justify-between gap-3">
      <div class="min-w-0">
        <p class="text-sm font-bold text-[var(--accent)]">Install Web App</p>
        <p class="text-xs text-[var(--text-muted)]">Add {APP_NAME} to your home screen as a standalone app.</p>
      </div>
      <button
        type="button"
        disabled={pwaInstall.installing}
        onclick={() => void pwaInstall.promptInstall()}
        class="shrink-0 h-10 px-4 rounded-xl bg-[var(--accent)] text-[var(--accent-fg)] text-xs font-bold cursor-pointer disabled:opacity-50"
      >
        {pwaInstall.installing ? 'Installing…' : 'Install'}
      </button>
    </section>
  {/if}

  {#snippet androidCard()}
    <section class="rounded-3xl border border-[var(--border)] bg-[var(--bg-card)] p-5 space-y-4">
      <div class="flex items-start justify-between gap-3">
        <div>
          <h2 class="text-lg font-bold">Android App (.apk)</h2>
          <p class="text-xs text-[var(--text-muted)]">v{meta.latestVersion} · {sizeLabel}</p>
        </div>
        <span class="rounded-full bg-[var(--accent-soft)] px-2.5 py-1 text-[11px] font-semibold text-[var(--accent)]">
          Direct Download
        </span>
      </div>

      <p class="text-xs text-[var(--text-muted)]">
        This is a direct APK download from GitHub Releases (not distributed via Google Play Store).
      </p>

      <a
        href={meta.downloadUrl}
        rel="external noopener noreferrer"
        class="w-full h-12 rounded-2xl bg-[var(--accent)] text-[var(--accent-fg)] font-bold text-sm flex items-center justify-center gap-2"
      >
        <Icon name="plus" size={16} />
        Download for Android
      </a>

      <div class="rounded-2xl bg-[var(--bg-elevated)] p-3 space-y-1">
        <p class="text-[11px] font-semibold text-[var(--text-muted)]">SHA-256 Checksum</p>
        <p class="text-[11px] font-mono break-all select-all text-[var(--text)]">{meta.sha256 ?? 'N/A'}</p>
      </div>

      <div class="space-y-2 text-xs text-[var(--text-muted)]">
        <h3 class="text-sm font-semibold text-[var(--text)]">How to install</h3>
        <ol class="list-decimal pl-4 space-y-1">
          <li>Tap <strong>Download for Android</strong> above and open the downloaded <code>gainline.apk</code>.</li>
          <li>When Android prompts, tap <strong>Settings → Allow from this source</strong> for your browser or file manager.</li>
          <li>If Google Play Protect shows an <strong>"Unknown app"</strong> warning, that happens because this APK is sideloaded directly rather than from Play Store. Tap <strong>Install anyway</strong> only if you downloaded it from this official page.</li>
        </ol>
        <h3 class="text-sm font-semibold text-[var(--text)] pt-1">Updating &amp; uninstalling</h3>
        <p>
          To update, download the new APK from here and install over your existing app (your local data stays intact). To uninstall, long-press the {APP_NAME} icon and tap <strong>Uninstall</strong>.
        </p>
      </div>
    </section>
  {/snippet}

  {#snippet iosCard()}
    <section class="rounded-3xl border border-[var(--border)] bg-[var(--bg-card)] p-5 space-y-3">
      <div class="flex items-center justify-between">
        <h2 class="text-lg font-bold">iPhone &amp; iPad (Safari)</h2>
        <span class="rounded-full bg-[var(--bg-elevated)] px-2.5 py-1 text-[11px] font-semibold text-[var(--text-muted)]">
          Add to Home Screen
        </span>
      </div>
      <p class="text-xs text-[var(--text-muted)]">
        {APP_NAME} runs as a full-screen offline-ready app on iOS without needing the App Store:
      </p>
      <ol class="list-decimal pl-4 space-y-1 text-xs text-[var(--text-muted)]">
        <li>Open this site in <strong>Safari</strong> on your iPhone or iPad.</li>
        <li>Tap the <strong>Share</strong> icon (square with upward arrow) at the bottom of Safari.</li>
        <li>Scroll down and tap <strong>Add to Home Screen</strong>, then tap <strong>Add</strong>.</li>
      </ol>
    </section>
  {/snippet}

  {#if os === 'ios'}
    {@render iosCard()}
    {@render androidCard()}
  {:else}
    {@render androidCard()}
    {@render iosCard()}
  {/if}
</div>
