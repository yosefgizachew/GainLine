<script lang="ts">
  import type { MuscleSlug } from '#lib/exercises/types';

  interface Props {
    primary: MuscleSlug | null;
    secondary?: MuscleSlug[];
    size?: number;
  }

  let { primary, secondary = [], size = 180 }: Props = $props();

  function fillFor(m: MuscleSlug): string {
    if (primary === m) return '#10b981';
    if (secondary.includes(m)) return 'rgba(16, 185, 129, 0.38)';
    return '#27272e';
  }
</script>

<div class="inline-flex items-center gap-3 select-none" aria-label="Muscle activation map">
  <!-- Front View -->
  <svg width={size * 0.48} height={size} viewBox="0 0 110 220" fill="none">
    <text x="55" y="12" text-anchor="middle" fill="#71717a" font-size="9" font-weight="600">FRONT</text>
    <!-- Head & Neck -->
    <circle cx="55" cy="28" r="11" fill="#3f3f46" />
    <rect x="49" y="38" width="12" height="9" rx="3" fill={fillFor('neck')} />
    <!-- Shoulders -->
    <ellipse cx="32" cy="54" rx="10" ry="7" fill={fillFor('shoulders')} />
    <ellipse cx="78" cy="54" rx="10" ry="7" fill={fillFor('shoulders')} />
    <!-- Chest -->
    <path d="M38 48h16v20H39c-3 0-5-3-5-7v-8c0-3 2-5 4-5Z" fill={fillFor('chest')} />
    <path d="M56 48h16c2 0 4 2 4 5v8c0 4-2 7-5 7H56V48Z" fill={fillFor('chest')} />
    <!-- Abs -->
    <rect x="43" y="70" width="24" height="36" rx="5" fill={fillFor('abs')} />
    <!-- Biceps -->
    <rect x="21" y="61" width="9" height="24" rx="4" fill={fillFor('biceps')} />
    <rect x="80" y="61" width="9" height="24" rx="4" fill={fillFor('biceps')} />
    <!-- Forearms -->
    <rect x="19" y="87" width="8" height="26" rx="4" fill={fillFor('forearms')} />
    <rect x="83" y="87" width="8" height="26" rx="4" fill={fillFor('forearms')} />
    <!-- Abductors (outer hip) -->
    <rect x="33" y="106" width="8" height="22" rx="4" fill={fillFor('abductors')} />
    <rect x="69" y="106" width="8" height="22" rx="4" fill={fillFor('abductors')} />
    <!-- Quads -->
    <rect x="39" y="110" width="13" height="44" rx="5" fill={fillFor('quads')} />
    <rect x="58" y="110" width="13" height="44" rx="5" fill={fillFor('quads')} />
    <!-- Adductors (inner thigh) -->
    <polygon points="52,112 55,112 54,146 51,146" fill={fillFor('adductors')} />
    <polygon points="55,112 58,112 59,146 56,146" fill={fillFor('adductors')} />
    <!-- Calves (front tibialis) -->
    <rect x="40" y="160" width="11" height="38" rx="5" fill={fillFor('calves')} />
    <rect x="59" y="160" width="11" height="38" rx="5" fill={fillFor('calves')} />
  </svg>

  <!-- Back View -->
  <svg width={size * 0.48} height={size} viewBox="0 0 110 220" fill="none">
    <text x="55" y="12" text-anchor="middle" fill="#71717a" font-size="9" font-weight="600">BACK</text>
    <!-- Head & Neck -->
    <circle cx="55" cy="28" r="11" fill="#3f3f46" />
    <rect x="49" y="38" width="12" height="9" rx="3" fill={fillFor('neck')} />
    <!-- Rear Delts -->
    <ellipse cx="32" cy="54" rx="10" ry="7" fill={fillFor('shoulders')} />
    <ellipse cx="78" cy="54" rx="10" ry="7" fill={fillFor('shoulders')} />
    <!-- Back (Lats + Upper/Lower Back) -->
    <path d="M38 48h34l-5 48H43L38 48Z" fill={fillFor('back')} />
    <!-- Triceps -->
    <rect x="21" y="61" width="9" height="24" rx="4" fill={fillFor('triceps')} />
    <rect x="80" y="61" width="9" height="24" rx="4" fill={fillFor('triceps')} />
    <!-- Forearms -->
    <rect x="19" y="87" width="8" height="26" rx="4" fill={fillFor('forearms')} />
    <rect x="83" y="87" width="8" height="26" rx="4" fill={fillFor('forearms')} />
    <!-- Glutes -->
    <ellipse cx="46" cy="112" rx="10" ry="11" fill={fillFor('glutes')} />
    <ellipse cx="64" cy="112" rx="10" ry="11" fill={fillFor('glutes')} />
    <!-- Hamstrings -->
    <rect x="39" y="125" width="13" height="33" rx="5" fill={fillFor('hamstrings')} />
    <rect x="58" y="125" width="13" height="33" rx="5" fill={fillFor('hamstrings')} />
    <!-- Calves -->
    <ellipse cx="45" cy="176" rx="6.5" ry="18" fill={fillFor('calves')} />
    <ellipse cx="65" cy="176" rx="6.5" ry="18" fill={fillFor('calves')} />
  </svg>
</div>
