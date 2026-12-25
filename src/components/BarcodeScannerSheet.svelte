<script lang="ts">
  import { onDestroy } from 'svelte';
  import type { MealSlot } from '#lib/db/types';
  import { type FoodSearchHit, lookupOpenFoodFactsBarcode } from '#lib/foods/search';
  import { appState } from '#lib/state/app.svelte';
  import Icon from './Icon.svelte';

  interface Props {
    open: boolean;
    mealSlot: MealSlot;
    onClose: () => void;
  }

  let { open, mealSlot, onClose }: Props = $props();

  let videoEl = $state<HTMLVideoElement | null>(null);
  let stream = $state<MediaStream | null>(null);
  let cameraError = $state<string | null>(null);
  let torchOn = $state(false);
  let torchSupported = $state(false);
  let manualCode = $state('');
  let lookingUp = $state(false);
  let foundFood = $state<FoodSearchHit | null>(null);
  let notFoundBarcode = $state<string | null>(null);
  let grams = $state(100);
  let scanInterval: ReturnType<typeof setInterval> | null = null;

  // Custom food fallback when barcode is missing
  let customName = $state('');
  let customKcal = $state('0');
  let customP = $state('0');
  let customC = $state('0');
  let customF = $state('0');

  async function startCamera() {
    cameraError = null;
    if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia) {
      cameraError = 'Camera unavailable (HTTPS required or unsupported browser). Enter barcode manually below.';
      return;
    }
    try {
      const s = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: 'environment' } },
      });
      stream = s;
      if (videoEl) {
        videoEl.srcObject = s;
        await videoEl.play().catch(() => {});
      }
      const track = s.getVideoTracks()[0];
      const caps = track?.getCapabilities?.() as { torch?: boolean } | undefined;
      torchSupported = Boolean(caps?.torch);

      const BarcodeDetectorCtor =
        (globalThis as unknown as { BarcodeDetector?: new (o: { formats: string[] }) => { detect: (v: HTMLVideoElement) => Promise<Array<{ rawValue: string }>> } })
          .BarcodeDetector ??
        (await import('barcode-detector')).BarcodeDetector;

      const detector = new BarcodeDetectorCtor({
        formats: ['ean_13', 'ean_8', 'upc_a', 'upc_e', 'qr_code'],
      });

      scanInterval = setInterval(async () => {
        if (!videoEl || lookingUp || foundFood) return;
        try {
          const codes = await detector.detect(videoEl);
          const code = codes[0]?.rawValue;
          if (code) {
            await handleBarcode(code);
          }
        } catch {
          // Ignore single frame errors
        }
      }, 450);
    } catch {
      cameraError = 'Camera permission denied or no camera detected. Enter barcode manually below.';
    }
  }

  function stopCamera() {
    if (scanInterval) {
      clearInterval(scanInterval);
      scanInterval = null;
    }
    if (stream) {
      for (const t of stream.getTracks()) t.stop();
      stream = null;
    }
    torchOn = false;
  }

  async function toggleTorch() {
    const track = stream?.getVideoTracks()[0];
    if (!track) return;
    torchOn = !torchOn;
    try {
      await track.applyConstraints({ advanced: [{ torch: torchOn } as MediaTrackConstraintSet] });
    } catch {
      torchOn = false;
    }
  }

  async function handleBarcode(code: string) {
    const clean = code.trim();
    if (!clean || lookingUp) return;
    lookingUp = true;
    notFoundBarcode = null;
    foundFood = null;

    try {
      const hit = await lookupOpenFoodFactsBarcode(clean);
      if (hit) {
        foundFood = hit;
        grams = 100;
        stopCamera();
      } else {
        notFoundBarcode = clean;
      }
    } catch {
      notFoundBarcode = clean;
    } finally {
      lookingUp = false;
    }
  }

  async function logFound() {
    if (!foundFood) return;
    const factor = grams / 100;
    await appState.addFoodLog({
      meal_slot: mealSlot,
      name: foundFood.name,
      kcal: Math.round(foundFood.kcal * factor),
      protein_g: Number((foundFood.protein_g * factor).toFixed(1)),
      carbs_g: Number((foundFood.carbs_g * factor).toFixed(1)),
      fat_g: Number((foundFood.fat_g * factor).toFixed(1)),
      servings: 1,
    });
    appState.toast(`Logged "${foundFood.name}"`, 'success');
    onClose();
  }

  async function saveCustomFromBarcode(e: SubmitEvent) {
    e.preventDefault();
    if (!customName.trim() || !notFoundBarcode) return;
    const kcal = Number(customKcal || 0);
    const p = Number(customP || 0);
    const c = Number(customC || 0);
    const f = Number(customF || 0);
    await appState.saveCustomFood({
      name: `${customName.trim()} [${notFoundBarcode}]`,
      serving_desc: '100 g',
      kcal,
      protein_g: p,
      carbs_g: c,
      fat_g: f,
      is_favorite: true,
    });
    await appState.addFoodLog({
      meal_slot: mealSlot,
      name: customName.trim(),
      kcal,
      protein_g: p,
      carbs_g: c,
      fat_g: f,
      servings: 1,
    });
    appState.toast('Saved & logged barcode food', 'success');
    onClose();
  }

  $effect(() => {
    if (open) {
      foundFood = null;
      notFoundBarcode = null;
      void startCamera();
    } else {
      stopCamera();
    }
  });

  onDestroy(() => stopCamera());
</script>

{#if open}
  <div class="fixed inset-0 z-50 bg-black/95 flex flex-col p-4 pt-safe pb-safe" role="dialog" aria-modal="true" aria-label="Barcode scanner">
    <div class="flex items-center justify-between text-white mb-3">
      <h2 class="text-base font-bold">Scan Barcode</h2>
      <div class="flex items-center gap-2">
        {#if torchSupported}
          <button type="button" onclick={toggleTorch} class="h-10 px-3 rounded-xl bg-white/10 text-xs font-semibold cursor-pointer">
            {torchOn ? 'Torch Off' : 'Torch'}
          </button>
        {/if}
        <button type="button" onclick={onClose} class="h-10 w-10 rounded-xl bg-white/10 inline-flex items-center justify-center cursor-pointer" aria-label="Close">
          <Icon name="x" size={18} />
        </button>
      </div>
    </div>

    {#if foundFood}
      <div class="rounded-3xl bg-[var(--bg-elevated)] border border-[var(--border)] p-5 space-y-4 text-[var(--text)]">
        <div>
          <span class="text-[10px] font-bold uppercase text-[var(--accent)]">Open Food Facts</span>
          <h3 class="text-lg font-bold">{foundFood.name}</h3>
          <p class="text-xs text-[var(--text-muted)]">Per 100g: {foundFood.kcal} kcal · P {foundFood.protein_g}g · C {foundFood.carbs_g}g · F {foundFood.fat_g}g</p>
        </div>
        <div>
          <label for="bc-grams" class="block text-xs text-[var(--text-muted)] mb-1">Serving (grams)</label>
          <input id="bc-grams" type="text" inputmode="decimal" bind:value={grams} class="w-full min-h-[44px] rounded-xl border border-[var(--border)] bg-[var(--bg-card)] px-3 text-sm tabular-nums" />
        </div>
        <button type="button" onclick={logFound} class="w-full min-h-[48px] rounded-2xl bg-[var(--accent)] text-[var(--accent-fg)] font-bold text-sm cursor-pointer">
          Log {Math.round((foundFood.kcal * grams) / 100)} kcal
        </button>
      </div>
    {:else if notFoundBarcode}
      <form onsubmit={saveCustomFromBarcode} class="rounded-3xl bg-[var(--bg-elevated)] border border-[var(--border)] p-5 space-y-3 text-[var(--text)]">
        <p class="text-sm font-bold">Barcode {notFoundBarcode} not found</p>
        <p class="text-xs text-[var(--text-muted)]">Create a custom food and remember this barcode for next time:</p>
        <input bind:value={customName} placeholder="Food name" required class="w-full min-h-[42px] rounded-xl border border-[var(--border)] bg-[var(--bg-card)] px-3 text-sm" />
        <div class="grid grid-cols-4 gap-2">
          <input type="text" inputmode="decimal" bind:value={customKcal} placeholder="kcal" class="min-h-[40px] rounded-xl border border-[var(--border)] bg-[var(--bg-card)] px-2 text-xs tabular-nums" />
          <input type="text" inputmode="decimal" bind:value={customP} placeholder="P (g)" class="min-h-[40px] rounded-xl border border-[var(--border)] bg-[var(--bg-card)] px-2 text-xs tabular-nums" />
          <input type="text" inputmode="decimal" bind:value={customC} placeholder="C (g)" class="min-h-[40px] rounded-xl border border-[var(--border)] bg-[var(--bg-card)] px-2 text-xs tabular-nums" />
          <input type="text" inputmode="decimal" bind:value={customF} placeholder="F (g)" class="min-h-[40px] rounded-xl border border-[var(--border)] bg-[var(--bg-card)] px-2 text-xs tabular-nums" />
        </div>
        <button type="submit" class="w-full min-h-[46px] rounded-2xl bg-[var(--accent)] text-[var(--accent-fg)] font-bold text-sm cursor-pointer">Save & Log</button>
      </form>
    {:else}
      <div class="flex-1 flex flex-col gap-3">
        {#if cameraError}
          <div class="rounded-2xl border border-[var(--warn)]/40 bg-[var(--warn)]/10 p-4 text-xs text-[var(--warn)]">{cameraError}</div>
        {:else}
          <div class="relative flex-1 rounded-3xl overflow-hidden bg-zinc-900 flex items-center justify-center">
            <video bind:this={videoEl} class="h-full w-full object-cover" muted playsinline></video>
            <div class="pointer-events-none absolute inset-x-10 h-32 rounded-2xl border-2 border-[var(--accent)]/80"></div>
          </div>
        {/if}

        <div class="flex gap-2">
          <input
            bind:value={manualCode}
            inputmode="numeric"
            placeholder="Or enter barcode (EAN / UPC)..."
            class="flex-1 min-h-[44px] rounded-xl border border-zinc-700 bg-zinc-900 px-3 text-sm text-white"
          />
          <button
            type="button"
            disabled={lookingUp || !manualCode.trim()}
            onclick={() => handleBarcode(manualCode)}
            class="h-11 px-4 rounded-xl bg-[var(--accent)] text-[var(--accent-fg)] text-xs font-bold disabled:opacity-40 cursor-pointer"
          >
            {lookingUp ? '...' : 'Lookup'}
          </button>
        </div>
      </div>
    {/if}
  </div>
{/if}
