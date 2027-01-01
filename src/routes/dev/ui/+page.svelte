<script lang="ts">
  import { onMount } from 'svelte';
  import { goto } from '$app/navigation';
  import { resolve } from '$app/paths';
  import type { SetType } from '#lib/exercises/types';

  onMount(() => {
    if (!import.meta.env.DEV) {
      void goto(resolve('/'), { replaceState: true });
    }
  });
  import { todayIso } from '#lib/units/convert';
  import DatePickerSheet from '../../../components/ui/DatePickerSheet.svelte';
  import NumberStepper from '../../../components/ui/NumberStepper.svelte';
  import PickerSheet from '../../../components/ui/PickerSheet.svelte';
  import RangeSlider from '../../../components/ui/RangeSlider.svelte';
  import RestTimerSheet from '../../../components/ui/RestTimerSheet.svelte';
  import RirSheet from '../../../components/ui/RirSheet.svelte';
  import SelectTrigger from '../../../components/ui/SelectTrigger.svelte';
  import SetTypeSheet from '../../../components/ui/SetTypeSheet.svelte';
  import Switch from '../../../components/ui/Switch.svelte';

  let pickerOpen = $state(false);
  let multiOpen = $state(false);
  let dateOpen = $state(false);
  let setTypeOpen = $state(false);
  let restOpen = $state(false);
  let rirOpen = $state(false);

  let singleVal = $state('moderate');
  let multiVals = $state<string[]>(['barbell', 'dumbbell']);
  let dateVal = $state(todayIso());
  let setType = $state<SetType>('working');
  let rirVal = $state(2);
  let weightVal = $state(80);
  let switchVal = $state(true);
  let sliderVal = $state(0.5);
</script>

<div class="space-y-5">
  <header>
    <h1 class="text-xl font-bold tracking-tight">UI Style Guide (/dev/ui)</h1>
    <p class="text-xs text-[var(--text-muted)]">All custom pickers, steppers, switches, and tokens.</p>
  </header>

  <section class="rounded-3xl border border-[var(--border)] bg-[var(--bg-card)] p-4 space-y-3">
    <h2 class="text-sm font-semibold">Pickers & Sheets</h2>
    <div class="grid grid-cols-2 gap-2.5">
      <SelectTrigger label="Single Picker" valueLabel={singleVal} onclick={() => (pickerOpen = true)} />
      <SelectTrigger label="Multi Picker" valueLabel={`${multiVals.length} selected`} onclick={() => (multiOpen = true)} />
      <SelectTrigger label="Date Picker" valueLabel={dateVal} onclick={() => (dateOpen = true)} />
      <SelectTrigger label="Set Type" valueLabel={setType} onclick={() => (setTypeOpen = true)} />
      <SelectTrigger label="Rest Timer" valueLabel="90s" onclick={() => (restOpen = true)} />
      <SelectTrigger label="RIR / RPE" valueLabel={`${rirVal} RIR`} onclick={() => (rirOpen = true)} />
    </div>
  </section>

  <section class="rounded-3xl border border-[var(--border)] bg-[var(--bg-card)] p-4 space-y-3">
    <h2 class="text-sm font-semibold">Steppers, Switch & Slider</h2>
    <div class="w-40">
      <NumberStepper value={weightVal} step={2.5} decimal={true} onchange={(v) => (weightVal = v)} />
    </div>
    <Switch checked={switchVal} label="Custom Switch Toggle" onchange={(v) => (switchVal = v)} />
    <RangeSlider value={sliderVal} min={0.1} max={1.0} step={0.05} onchange={(v) => (sliderVal = v)} />
  </section>
</div>

<PickerSheet
  open={pickerOpen}
  title="Activity Level"
  value={singleVal}
  options={[
    { value: 'light', label: 'Light', description: '1–3 workouts/week', badge: 'L', badgeColor: '#38bdf8' },
    { value: 'moderate', label: 'Moderate', description: '3–5 workouts/week', badge: 'M', badgeColor: '#10b981' },
    { value: 'very', label: 'Very Active', description: '6–7 workouts/week', badge: 'V', badgeColor: '#f59e0b' },
  ]}
  onSelect={(v) => (singleVal = v)}
  onClose={() => (pickerOpen = false)}
/>

<PickerSheet
  open={multiOpen}
  title="Equipment"
  multiple={true}
  values={multiVals}
  options={[
    { value: 'barbell', label: 'Barbell' },
    { value: 'dumbbell', label: 'Dumbbell' },
    { value: 'cable', label: 'Cable' },
  ]}
  onApply={(vals) => (multiVals = vals)}
  onClose={() => (multiOpen = false)}
/>

<DatePickerSheet open={dateOpen} value={dateVal} onSelect={(d) => (dateVal = d)} onClose={() => (dateOpen = false)} />
<SetTypeSheet open={setTypeOpen} setNumber={1} value={setType} onSelect={(t) => (setType = t)} onRemove={() => {}} onClose={() => (setTypeOpen = false)} />
<RestTimerSheet open={restOpen} seconds={90} onStart={() => {}} onClose={() => (restOpen = false)} />
<RirSheet open={rirOpen} value={rirVal} onSelect={(r) => (rirVal = r)} onClose={() => (rirOpen = false)} />
