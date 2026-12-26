<script lang="ts">
  import { fade } from 'svelte/transition';
  import type { ExerciseRecord } from '#lib/exercises/types';
  import { resolveExerciseMedia } from '#lib/media/index';
  import Icon from './Icon.svelte';
  import MuscleMap from './MuscleMap.svelte';

  interface Props {
    exercise: ExerciseRecord;
    compact?: boolean;
  }

  let { exercise, compact = false }: Props = $props();

  const plan = $derived(resolveExerciseMedia(exercise));
  let paused = $state(false);
  let frameIdx = $state(0);
  let fullscreenOpen = $state(false);
  let imageError = $state(false);

  $effect(() => {
    paused = plan.startPaused;
    frameIdx = 0;
    imageError = false;
  });

  $effect(() => {
    if (plan.mode !== 'frames' || paused || plan.frames.length < 2) return;
    const id = setInterval(() => {
      frameIdx = (frameIdx + 1) % plan.frames.length;
    }, 800);
    return () => clearInterval(id);
  });
</script>

<!-- Fixed-height light background pane prevents layout shift -->
<div class="relative w-full {compact ? 'h-40 rounded-2xl' : 'h-56 rounded-3xl'} bg-zinc-100 text-zinc-900 overflow-hidden flex items-center justify-center border border-[var(--border)]">
  {#if !imageError && (plan.mode === 'frames' || plan.mode === 'image') && plan.frames.length > 0}
    <button
      type="button"
      onclick={() => (fullscreenOpen = true)}
      class="relative w-full h-full cursor-zoom-in"
      aria-label="View {exercise.name} frames full screen"
    >
      {#each plan.frames as src, i (`${i}-${src}`)}
        <img
          src={src}
          alt="{exercise.name} frame {i + 1}"
          loading="lazy"
          onerror={() => (imageError = true)}
          class="absolute inset-0 h-full w-full object-contain transition-opacity duration-300 {i === frameIdx ? 'opacity-100' : 'opacity-0'}"
        />
      {/each}
    </button>
  {:else}
    <MuscleMap primary={exercise.primary_muscle} secondary={exercise.secondary_muscles} size={compact ? 130 : 185} />
  {/if}

  {#if plan.mode === 'frames'}
    <button
      type="button"
      onclick={() => (paused = !paused)}
      aria-label={paused ? 'Play demonstration' : 'Pause demonstration'}
      class="absolute top-3 right-3 h-9 px-3 rounded-full bg-zinc-900/80 text-white text-xs font-semibold backdrop-blur-xs hover:bg-zinc-900 transition cursor-pointer"
    >
      {paused ? 'Play' : 'Pause'}
    </button>
  {/if}

  {#if exercise.approximate_demo}
    <span class="absolute top-3 left-3 rounded-full bg-zinc-900/80 text-amber-300 px-2.5 py-1 text-[10px] font-semibold">
      Similar movement shown
    </span>
  {/if}

  {#if plan.attributionText}
    <span class="absolute bottom-2 left-3 text-[10px] text-zinc-500">
      {plan.attributionText}
    </span>
  {/if}
</div>

{#if fullscreenOpen && plan.frames.length > 0}
  <div class="fixed inset-0 z-50 bg-black/90 flex flex-col items-center justify-center p-4" role="dialog" aria-modal="true" transition:fade={{ duration: 140 }}>
    <div class="w-full max-w-lg flex items-center justify-between text-white mb-3">
      <span class="text-sm font-semibold truncate">{exercise.name} — Frame {frameIdx + 1}/{plan.frames.length}</span>
      <button type="button" onclick={() => (fullscreenOpen = false)} class="h-10 w-10 rounded-xl bg-white/10 inline-flex items-center justify-center cursor-pointer" aria-label="Close">
        <Icon name="x" size={18} />
      </button>
    </div>
    <div class="w-full max-w-lg h-[65vh] rounded-3xl bg-zinc-100 overflow-hidden flex items-center justify-center">
      <img src={plan.frames[frameIdx]} alt={exercise.name} class="h-full w-full object-contain" />
    </div>
    {#if plan.frames.length > 1}
      <div class="flex gap-3 mt-4">
        <button
          type="button"
          onclick={() => (frameIdx = (frameIdx - 1 + plan.frames.length) % plan.frames.length)}
          class="h-11 px-5 rounded-2xl bg-white/15 text-white text-xs font-semibold cursor-pointer"
        >
          ← Prev frame
        </button>
        <button
          type="button"
          onclick={() => (frameIdx = (frameIdx + 1) % plan.frames.length)}
          class="h-11 px-5 rounded-2xl bg-[var(--accent)] text-[var(--accent-fg)] text-xs font-bold cursor-pointer"
        >
          Next frame →
        </button>
      </div>
    {/if}
  </div>
{/if}
