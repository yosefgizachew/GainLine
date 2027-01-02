<script lang="ts">
  import { onDestroy, untrack } from 'svelte';
  import Icon from './Icon.svelte';

  interface Props {
    open: boolean;
    onClose: () => void;
    onConfirm: (dataUrl: string) => void;
  }

  let { open, onClose, onConfirm }: Props = $props();

  let videoEl = $state<HTMLVideoElement | null>(null);
  let activeStream: MediaStream | null = null;
  let startToken = 0;

  let starting = $state(false);
  let streamReady = $state(false);
  let capturing = $state(false);
  let cameraError = $state<string | null>(null);
  let capturedDataUrl = $state<string | null>(null);

  function stopTracks(mediaStream: MediaStream | null) {
    if (!mediaStream) return;
    for (const track of mediaStream.getTracks()) {
      try {
        track.stop();
      } catch (err) {
        console.warn('[FoodCameraSheet] Failed to stop media track:', err);
      }
    }
  }

  function stopStream() {
    startToken += 1;
    stopTracks(activeStream);
    activeStream = null;
    if (videoEl) {
      try {
        videoEl.pause();
      } catch {
        // Ignore pause errors
      }
      videoEl.srcObject = null;
    }
    streamReady = false;
  }

  async function waitForVideoReady(el: HTMLVideoElement, token: number): Promise<boolean> {
    if (el.videoWidth > 0 && el.videoHeight > 0 && el.readyState >= 2) {
      return true;
    }
    return new Promise((resolve) => {
      let settled = false;
      const finish = (ok: boolean) => {
        if (settled) return;
        settled = true;
        el.removeEventListener('loadedmetadata', check);
        el.removeEventListener('canplay', check);
        clearTimeout(timer);
        resolve(ok);
      };
      const check = () => {
        if (!open || token !== startToken) {
          finish(false);
          return;
        }
        if (el.videoWidth > 0 && el.videoHeight > 0) {
          finish(true);
        }
      };
      const timer = setTimeout(() => {
        finish(el.videoWidth > 0 && el.videoHeight > 0);
      }, 3000);
      el.addEventListener('loadedmetadata', check);
      el.addEventListener('canplay', check);
    });
  }

  async function startCamera() {
    stopStream();
    const myToken = startToken;
    cameraError = null;
    capturedDataUrl = null;
    if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia) {
      cameraError = 'Camera is unavailable in this browser or requires HTTPS. Use Upload Photo instead.';
      return;
    }
    starting = true;
    try {
      const mediaStream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: 'environment' } },
        audio: false,
      });
      if (!open || myToken !== startToken) {
        stopTracks(mediaStream);
        return;
      }
      activeStream = mediaStream;
      if (!videoEl) {
        stopStream();
        cameraError = 'Camera view is not ready. Please try again.';
        return;
      }
      videoEl.srcObject = mediaStream;
      await videoEl.play().catch((err) => {
        console.warn('[FoodCameraSheet] video.play() rejected:', err);
      });
      const ready = await waitForVideoReady(videoEl, myToken);
      if (!open || myToken !== startToken) {
        stopStream();
        return;
      }
      if (!ready) {
        console.warn('[FoodCameraSheet] Video dimensions stayed 0 after metadata wait', {
          readyState: videoEl.readyState,
          videoWidth: videoEl.videoWidth,
          videoHeight: videoEl.videoHeight,
        });
        stopStream();
        cameraError = 'Camera feed did not become ready. Please try again or use Upload Photo.';
        return;
      }
      streamReady = true;
    } catch (err) {
      console.error('[FoodCameraSheet] startCamera error:', err);
      stopStream();
      const name = err instanceof DOMException ? err.name : '';
      if (name === 'NotAllowedError' || name === 'PermissionDeniedError') {
        cameraError = 'Camera permission was denied. Allow camera access in your browser settings or use Upload Photo.';
      } else if (name === 'NotFoundError' || name === 'DevicesNotFoundError') {
        cameraError = 'No camera was detected on this device. Use Upload Photo instead.';
      } else {
        cameraError = 'Could not start the camera. Use Upload Photo instead.';
      }
    } finally {
      if (myToken === startToken) {
        starting = false;
      }
    }
  }

  function captureFrame() {
    if (capturing) return;
    if (!videoEl || !activeStream || videoEl.videoWidth === 0 || videoEl.videoHeight === 0) {
      console.warn('[FoodCameraSheet] Capture skipped — video not ready', {
        hasVideo: Boolean(videoEl),
        hasStream: Boolean(activeStream),
        readyState: videoEl?.readyState,
        videoWidth: videoEl?.videoWidth,
        videoHeight: videoEl?.videoHeight,
      });
      cameraError = 'Camera feed is not ready yet. Please wait a moment and try again.';
      return;
    }

    capturing = true;
    cameraError = null;
    try {
      const maxCaptureDim = 1600;
      const scale = Math.min(1, maxCaptureDim / Math.max(videoEl.videoWidth, videoEl.videoHeight));
      const width = Math.max(1, Math.round(videoEl.videoWidth * scale));
      const height = Math.max(1, Math.round(videoEl.videoHeight * scale));

      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        throw new Error('Could not initialize canvas for photo capture.');
      }
      ctx.drawImage(videoEl, 0, 0, width, height);
      const dataUrl = canvas.toDataURL('image/jpeg', 0.92);
      if (!dataUrl || !dataUrl.startsWith('data:image/jpeg')) {
        throw new Error('Failed to encode captured frame as JPEG.');
      }
      capturedDataUrl = dataUrl;
      stopStream();
    } catch (err) {
      console.error('[FoodCameraSheet] captureFrame error:', err);
      cameraError = err instanceof Error ? err.message : 'Could not capture photo on this browser.';
      stopStream();
    } finally {
      capturing = false;
    }
  }

  function retake() {
    capturedDataUrl = null;
    cameraError = null;
    stopStream();
    void startCamera();
  }

  function confirmPhoto() {
    if (!capturedDataUrl) return;
    const result = capturedDataUrl;
    capturedDataUrl = null;
    cameraError = null;
    stopStream();
    onConfirm(result);
    onClose();
  }

  function handleClose() {
    capturedDataUrl = null;
    cameraError = null;
    stopStream();
    onClose();
  }

  $effect(() => {
    if (open) {
      untrack(() => {
        void startCamera();
      });
      return () => {
        stopStream();
      };
    } else {
      capturedDataUrl = null;
      cameraError = null;
      stopStream();
    }
  });

  onDestroy(() => {
    stopStream();
  });
</script>

<svelte:window
  onpagehide={() => {
    if (open) stopStream();
  }}
/>

{#if open}
  <div class="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/75 p-0 sm:p-4">
    <div class="w-full max-w-md rounded-t-3xl sm:rounded-3xl bg-[var(--bg-card)] border border-[var(--border)] p-4 pb-safe space-y-4">
      <div class="flex items-center justify-between">
        <div>
          <h2 class="text-base font-bold">{capturedDataUrl ? 'Preview photo' : 'Take food photo'}</h2>
          <p class="text-xs text-[var(--text-muted)]">
            {capturedDataUrl ? 'Retake or confirm to prepare your estimate.' : 'Center your meal in the frame.'}
          </p>
        </div>
        <button
          type="button"
          onclick={handleClose}
          class="h-9 w-9 inline-flex items-center justify-center rounded-xl border border-[var(--border)] bg-[var(--bg-elevated)] cursor-pointer"
          aria-label="Close camera"
        >
          <Icon name="x" size={16} />
        </button>
      </div>

      <div class="relative rounded-2xl overflow-hidden bg-black aspect-[4/3] flex items-center justify-center">
        {#if capturedDataUrl}
          <img src={capturedDataUrl} alt="Captured meal preview" class="w-full h-full object-contain" />
        {:else}
          <video bind:this={videoEl} autoplay playsinline muted class="w-full h-full object-cover"></video>
          {#if (starting || !streamReady) && !cameraError}
            <div class="absolute inset-0 flex items-center justify-center bg-black/50 text-xs text-white/80">
              Starting camera…
            </div>
          {/if}
        {/if}
      </div>

      {#if cameraError}
        <div class="rounded-2xl border border-[var(--danger)]/40 bg-[var(--danger)]/10 px-3.5 py-2.5 text-xs text-[var(--danger)] flex items-start gap-2">
          <Icon name="alert" size={15} class="shrink-0 mt-0.5" />
          <span>{cameraError}</span>
        </div>
      {/if}

      {#if capturedDataUrl}
        <div class="grid grid-cols-2 gap-2.5">
          <button
            type="button"
            onclick={retake}
            class="min-h-[46px] rounded-2xl border border-[var(--border)] bg-[var(--bg-elevated)] text-sm font-semibold hover:bg-[var(--bg-hover)] cursor-pointer"
          >
            Retake
          </button>
          <button
            type="button"
            onclick={confirmPhoto}
            class="min-h-[46px] rounded-2xl bg-[var(--accent)] text-[var(--accent-fg)] text-sm font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <Icon name="check" size={16} />
            Use Photo
          </button>
        </div>
      {:else if cameraError}
        <div class="grid grid-cols-2 gap-2.5">
          <button
            type="button"
            onclick={handleClose}
            class="min-h-[46px] rounded-2xl border border-[var(--border)] bg-[var(--bg-elevated)] text-sm font-semibold cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="button"
            onclick={() => void startCamera()}
            class="min-h-[46px] rounded-2xl bg-[var(--accent)] text-[var(--accent-fg)] text-sm font-semibold cursor-pointer"
          >
            Try Again
          </button>
        </div>
      {:else}
        <div class="grid grid-cols-2 gap-2.5">
          <button
            type="button"
            onclick={handleClose}
            class="min-h-[46px] rounded-2xl border border-[var(--border)] bg-[var(--bg-elevated)] text-sm font-semibold cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="button"
            onclick={captureFrame}
            disabled={starting || !streamReady || capturing}
            class="min-h-[46px] rounded-2xl bg-[var(--accent)] text-[var(--accent-fg)] text-sm font-semibold inline-flex items-center justify-center gap-1.5 disabled:opacity-45 cursor-pointer"
          >
            <Icon name="camera" size={16} />
            {capturing ? 'Capturing…' : 'Capture'}
          </button>
        </div>
      {/if}
    </div>
  </div>
{/if}
