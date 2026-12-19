<script lang="ts">
  import type { ExerciseRecord } from '#lib/exercises/types';
  import { resolveExerciseMedia } from '#lib/media/index';
  import MuscleMap from './MuscleMap.svelte';

  interface Props {
    exercise: ExerciseRecord;
  }

  let { exercise }: Props = $props();

  const plan = $derived(resolveExerciseMedia(exercise));
  let paused = $state(false);
  let frameIdx = $state(0);
  let videoEl = $state<HTMLVideoElement | null>(null);

  $effect(() => {
    paused = plan.startPaused;
  });

  $effect(() => {
    if (plan.mode !== 'frames' || paused || !plan.endFrameUrl) return;
    const id = setInterval(() => {
      frameIdx = frameIdx === 0 ? 1 : 0;
    }, 900);
    return () => clearInterval(id);
  });

  $effect(() => {
    if (!videoEl) return;
    if (paused) videoEl.pause();
    else void videoEl.play().catch(() => {});
  });

  function togglePause() {
    paused = !paused;
  }
</script>

<!-- Light background pane so dark/outline figures stand out clearly in dark mode -->
<div class="relative w-full h-56 rounded-3xl bg-zinc-100 text-zinc-900 overflow-hidden flex items-center justify-center border border-[var(--border)]">
  {#if plan.mode === 'video' && plan.primaryUrl}
    <video
      bind:this={videoEl}
      src={plan.primaryUrl}
      poster={plan.posterUrl}
      muted
      loop
      playsinline
      autoplay={!plan.startPaused}
      class="h-full w-full object-contain"
    ></video>
  {:else if (plan.mode === 'frames' || plan.mode === 'image') && plan.primaryUrl}
    <img
      src={frameIdx === 1 && plan.endFrameUrl ? plan.endFrameUrl : plan.primaryUrl}
      alt={exercise.name}
      loading="lazy"
      class="h-full w-full object-contain"
    />
  {:else}
    <MuscleMap primary={exercise.primary_muscle} secondary={exercise.secondary_muscles} size={185} />
  {/if}

  <button
    type="button"
    onclick={togglePause}
    aria-label={paused ? 'Play demonstration' : 'Pause demonstration'}
    class="absolute top-3 right-3 h-9 px-3 rounded-full bg-zinc-900/80 text-white text-xs font-semibold backdrop-blur-xs hover:bg-zinc-900 transition cursor-pointer"
  >
    {paused ? 'Play' : 'Pause'}
  </button>

  {#if plan.attributionText}
    <span class="absolute bottom-2 left-3 text-[10px] text-zinc-500">
      {plan.attributionText}
    </span>
  {/if}
</div>
