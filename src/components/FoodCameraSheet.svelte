<script lang="ts">
  import { onDestroy } from 'svelte';
  import Icon from './Icon.svelte';

  interface Props {
    open: boolean;
    onClose: () => void;
    onConfirm: (dataUrl: string) => void;
  }

  let { open, onClose, onConfirm }: Props = $props();

  let videoEl = $state<HTMLVideoElement | null>(null);
  let stream = $state<MediaStream | null>(null);
  let starting = $state(false);
  let cameraError = $state<string | null>(null);
  let capturedDataUrl = $state<string | null>(null);

  function stopStream() {
    if (stream) {
      for (const track of stream.getTracks()) track.stop();
      stream = null;
    }
    if (videoEl) {
      videoEl.srcObject = null;
    }
  }

  async function startCamera() {
    stopStream();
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
      if (!open) {
        for (const track of mediaStream.getTracks()) track.stop();
        return;
      }
      stream = mediaStream;
      if (videoEl) {
        videoEl.srcObject = mediaStream;
        await videoEl.play().catch(() => {});
      }
    } catch (err) {
      const name = err instanceof DOMException ? err.name : '';
      if (name === 'NotAllowedError' || name === 'PermissionDeniedError') {
        cameraError = 'Camera permission was denied. Allow camera access in your browser settings or use Upload Photo.';
      } else if (name === 'NotFoundError' || name === 'DevicesNotFoundError') {
        cameraError = 'No camera was detected on this device. Use Upload Photo instead.';
      } else {
        cameraError = 'Could not start the camera. Use Upload Photo instead.';
      }
    } finally {
      starting = false;
    }
  }

  function captureFrame() {
    if (!videoEl || videoEl.videoWidth === 0 || videoEl.videoHeight === 0) {
      cameraError = 'Camera feed is not ready yet. Please try again.';
      return;
    }
    const canvas = document.createElement('canvas');
    canvas.width = videoEl.videoWidth;
    canvas.height = videoEl.videoHeight;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      cameraError = 'Could not capture photo on this browser.';
      return;
    }
    ctx.drawImage(videoEl, 0, 0, canvas.width, canvas.height);
    capturedDataUrl = canvas.toDataURL('image/jpeg', 0.92);
    stopStream();
  }

  function retake() {
    void startCamera();
  }

  function confirmPhoto() {
    if (!capturedDataUrl) return;
    const result = capturedDataUrl;
    capturedDataUrl = null;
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
      void startCamera();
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
          {#if starting && !cameraError}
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
            disabled={starting || !stream}
            class="min-h-[46px] rounded-2xl bg-[var(--accent)] text-[var(--accent-fg)] text-sm font-semibold inline-flex items-center justify-center gap-1.5 disabled:opacity-45 cursor-pointer"
          >
            <Icon name="camera" size={16} />
            Capture
          </button>
        </div>
      {/if}
    </div>
  </div>
{/if}
