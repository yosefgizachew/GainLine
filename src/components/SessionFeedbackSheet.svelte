<script lang="ts">
  import { fade, fly } from 'svelte/transition';
  import { MUSCLE_GROUPS, type MuscleSlug } from '#lib/exercises/index';
  import { getPlatform } from '#lib/platform/index';
  import type { SessionFeedbackRecord } from '#lib/training/index';
  import Icon from './Icon.svelte';

  interface Props {
    open: boolean;
    muscles: MuscleSlug[];
    onSubmit: (
      items: Array<
        Pick<SessionFeedbackRecord, 'muscle' | 'pump' | 'soreness' | 'joint_pain' | 'difficulty'>
      >,
    ) => void;
    onSkip: () => void;
  }

  let { open, muscles, onSubmit, onSkip }: Props = $props();

  type DraftItem = {
    pump: SessionFeedbackRecord['pump'];
    soreness: SessionFeedbackRecord['soreness'];
    joint_pain: SessionFeedbackRecord['joint_pain'];
    difficulty: SessionFeedbackRecord['difficulty'];
  };

  let drafts = $state<Record<string, DraftItem>>({});

  $effect(() => {
    if (open) {
      const next: Record<string, DraftItem> = {};
      for (const m of muscles) {
        next[m] = { pump: 'ok', soreness: 'mild', joint_pain: 'none', difficulty: 'moderate' };
      }
      drafts = next;
    }
  });

  function muscleName(slug: MuscleSlug): string {
    return MUSCLE_GROUPS.find((m) => m.slug === slug)?.name ?? slug;
  }

  function setField<K extends keyof DraftItem>(muscle: MuscleSlug, key: K, val: DraftItem[K]) {
    void getPlatform().haptics.impact('light');
    drafts = {
      ...drafts,
      [muscle]: { ...(drafts[muscle] ?? { pump: 'ok', soreness: 'mild', joint_pain: 'none', difficulty: 'moderate' }), [key]: val },
    };
  }

  function submit() {
    const items = muscles.map((m) => ({
      muscle: m,
      ...(drafts[m] ?? { pump: 'ok', soreness: 'mild', joint_pain: 'none', difficulty: 'moderate' }),
    }));
    onSubmit(items);
  }
</script>

{#if open}
  <div class="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4" role="dialog" aria-modal="true" aria-label="Post-session feedback">
    <button
      type="button"
      class="fixed inset-0 bg-black/60 backdrop-blur-xs cursor-default"
      transition:fade={{ duration: 150 }}
      onclick={onSkip}
      aria-label="Skip feedback"
    ></button>

    <div
      transition:fly={{ y: 240, duration: 220 }}
      class="relative z-10 w-full max-w-md rounded-t-3xl sm:rounded-3xl border border-[var(--border)] bg-[var(--bg-elevated)] px-5 pt-4 pb-6 pb-safe max-h-[85vh] overflow-y-auto space-y-4"
    >
      <div class="flex items-center justify-between">
        <div>
          <h2 class="text-base font-bold">Session Feedback</h2>
          <p class="text-xs text-[var(--text-muted)]">Guides weekly volume &amp; deload timing (guidance, not medical advice).</p>
        </div>
        <button type="button" onclick={onSkip} class="h-9 w-9 inline-flex items-center justify-center rounded-xl text-[var(--text-muted)] cursor-pointer" aria-label="Close">
          <Icon name="x" size={18} />
        </button>
      </div>

      <div class="space-y-4">
        {#each muscles as m (m)}
          {@const d = drafts[m] ?? { pump: 'ok', soreness: 'mild', joint_pain: 'none', difficulty: 'moderate' }}
          <div class="rounded-2xl border border-[var(--border)] bg-[var(--bg-card)] p-3.5 space-y-2.5">
            <p class="text-sm font-bold">{muscleName(m)}</p>

            <div>
              <p class="text-[11px] font-medium text-[var(--text-muted)] mb-1">Pump</p>
              <div class="grid grid-cols-3 gap-1.5">
                {#each (['low', 'ok', 'great'] as const) as opt (opt)}
                  <button
                    type="button"
                    onclick={() => setField(m, 'pump', opt)}
                    class="min-h-[36px] rounded-xl border text-xs font-semibold capitalize cursor-pointer {d.pump === opt
                      ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]'
                      : 'border-[var(--border)] bg-[var(--bg-elevated)] text-[var(--text-muted)]'}"
                  >
                    {opt}
                  </button>
                {/each}
              </div>
            </div>

            <div>
              <p class="text-[11px] font-medium text-[var(--text-muted)] mb-1">Soreness from last session</p>
              <div class="grid grid-cols-4 gap-1">
                {#each ([
                  { v: 'none', l: 'None' },
                  { v: 'mild', l: 'Mild' },
                  { v: 'still_sore', l: 'Still sore' },
                  { v: 'too_sore', l: 'Too sore' },
                ] as const) as opt (opt.v)}
                  <button
                    type="button"
                    onclick={() => setField(m, 'soreness', opt.v)}
                    class="min-h-[36px] rounded-xl border text-[11px] font-semibold cursor-pointer {d.soreness === opt.v
                      ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]'
                      : 'border-[var(--border)] bg-[var(--bg-elevated)] text-[var(--text-muted)]'}"
                  >
                    {opt.l}
                  </button>
                {/each}
              </div>
            </div>

            <div>
              <p class="text-[11px] font-medium text-[var(--text-muted)] mb-1">Joint / tendon pain</p>
              <div class="grid grid-cols-3 gap-1.5">
                {#each (['none', 'mild', 'limiting'] as const) as opt (opt)}
                  <button
                    type="button"
                    onclick={() => setField(m, 'joint_pain', opt)}
                    class="min-h-[36px] rounded-xl border text-xs font-semibold capitalize cursor-pointer {d.joint_pain === opt
                      ? opt === 'limiting'
                        ? 'border-[var(--danger)] bg-[var(--danger)]/15 text-[var(--danger)]'
                        : 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]'
                      : 'border-[var(--border)] bg-[var(--bg-elevated)] text-[var(--text-muted)]'}"
                  >
                    {opt}
                  </button>
                {/each}
              </div>
            </div>

            <div>
              <p class="text-[11px] font-medium text-[var(--text-muted)] mb-1">Session difficulty</p>
              <div class="grid grid-cols-4 gap-1">
                {#each (['easy', 'moderate', 'hard', 'max'] as const) as opt (opt)}
                  <button
                    type="button"
                    onclick={() => setField(m, 'difficulty', opt)}
                    class="min-h-[36px] rounded-xl border text-[11px] font-semibold capitalize cursor-pointer {d.difficulty === opt
                      ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]'
                      : 'border-[var(--border)] bg-[var(--bg-elevated)] text-[var(--text-muted)]'}"
                  >
                    {opt}
                  </button>
                {/each}
              </div>
            </div>
          </div>
        {/each}
      </div>

      <div class="grid grid-cols-2 gap-2 pt-1">
        <button type="button" onclick={onSkip} class="min-h-[46px] rounded-2xl border border-[var(--border)] bg-[var(--bg-card)] text-xs font-semibold cursor-pointer">
          Skip
        </button>
        <button type="button" onclick={submit} class="min-h-[46px] rounded-2xl bg-[var(--accent)] text-[var(--accent-fg)] text-xs font-bold cursor-pointer">
          Save feedback
        </button>
      </div>
    </div>
  </div>
{/if}
