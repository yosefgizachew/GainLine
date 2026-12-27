import type { AnalyticsFilter, AnalyticsSnapshot } from './types';

function csvEscape(val: string | number | null | undefined): string {
  if (val === null || val === undefined) return '';
  const s = String(val);
  if (s.includes(',') || s.includes('"') || s.includes('\n')) {
    return `"${s.replaceAll('"', '""')}"`;
  }
  return s;
}

/**
 * Exports filtered analytics metrics to CSV.
 * Direct sets and effective sets are always kept in separate columns,
 * and unavailable values are left blank rather than fabricated.
 */
export function buildAnalyticsCsv(snapshot: AnalyticsSnapshot, filter: AnalyticsFilter): string {
  const lines: string[] = [];
  lines.push('# TrackFuel Analytics Export');
  lines.push(`# Date Range,${csvEscape(snapshot.dateFrom)},${csvEscape(snapshot.dateTo)}`);
  lines.push(
    `# Active Filters,muscles=${csvEscape(filter.muscles.join('|'))},exercises=${csvEscape(filter.exerciseIds.join('|'))},routines=${csvEscape(filter.routineIds.join('|'))},blocks=${csvEscape(filter.blockIds.join('|'))}`,
  );
  lines.push('');

  lines.push('Section,Metric,Current,Previous,AbsDelta,PctDelta');
  const cmp = snapshot.comparison;
  const rows: Array<[string, string, number | null, number | null, number | null, number | null]> =
    [
      [
        'Output',
        'Workouts',
        cmp.workouts.current,
        cmp.workouts.previous,
        cmp.workouts.absDelta,
        cmp.workouts.pctDelta,
      ],
      [
        'Output',
        'Direct Sets',
        cmp.directSets.current,
        cmp.directSets.previous,
        cmp.directSets.absDelta,
        cmp.directSets.pctDelta,
      ],
      [
        'Output',
        'Effective Sets',
        cmp.effectiveSets.current,
        cmp.effectiveSets.previous,
        cmp.effectiveSets.absDelta,
        cmp.effectiveSets.pctDelta,
      ],
      [
        'Output',
        'Volume (kg)',
        cmp.volumeKg.current,
        cmp.volumeKg.previous,
        cmp.volumeKg.absDelta,
        cmp.volumeKg.pctDelta,
      ],
      [
        'Output',
        'Duration (min)',
        cmp.durationMinutes.current,
        cmp.durationMinutes.previous,
        cmp.durationMinutes.absDelta,
        cmp.durationMinutes.pctDelta,
      ],
      ['Output', 'Full Reps', snapshot.output.totalReps, null, null, null],
      ['Output', 'Partial Reps (separate)', snapshot.output.totalPartialReps, null, null, null],
      [
        'Intensity',
        'Hard Sets',
        cmp.hardSets.current,
        cmp.hardSets.previous,
        cmp.hardSets.absDelta,
        cmp.hardSets.pctDelta,
      ],
      [
        'Intensity',
        'Close to Technical Failure (RIR 1-2)',
        snapshot.intensity.closeToFailureSets,
        null,
        null,
        null,
      ],
      [
        'Intensity',
        'Technical Failure (RIR 0 / F)',
        snapshot.intensity.technicalFailureSets,
        null,
        null,
        null,
      ],
      ['Intensity', 'Lower Effort (RIR 4+)', snapshot.intensity.lowerEffortSets, null, null, null],
      ['Intensity', 'Average RIR', snapshot.intensity.avgRir, null, null, null],
      [
        'Intensity',
        'Average Relative Load (% e1RM)',
        snapshot.intensity.avgRelativeLoadPct,
        null,
        null,
        null,
      ],
    ];
  for (const r of rows) {
    lines.push(r.map(csvEscape).join(','));
  }

  lines.push('');
  lines.push(
    'Muscle,Direct Sets,Indirect Sets,Effective Sets,Frequency,Volume (kg),Target Direct Sets,Target Effective Sets',
  );
  for (const m of snapshot.muscles) {
    lines.push(
      [
        m.label,
        m.directSets,
        m.indirectSets,
        m.effectiveSets,
        m.frequency,
        m.volumeKg,
        m.targetDirectSets,
        m.targetEffectiveSets,
      ]
        .map(csvEscape)
        .join(','),
    );
  }

  return lines.join('\n');
}

function escapeHtml(s: string): string {
  return s
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');
}

/**
 * Generates a formatted printable HTML report suitable for Save-as-PDF via browser print.
 */
export function buildAnalyticsPrintHtml(
  snapshot: AnalyticsSnapshot,
  title = 'TrackFuel Analytics Report',
): string {
  const muscleRows = snapshot.muscles
    .map(
      (m) => `
      <tr>
        <td>${escapeHtml(m.label)}</td>
        <td>${m.directSets}</td>
        <td>${m.indirectSets}</td>
        <td><strong>${m.effectiveSets}</strong></td>
        <td>${m.frequency}</td>
        <td>${m.volumeKg.toLocaleString()} kg</td>
        <td>${m.targetDirectSets ?? '—'}</td>
      </tr>`,
    )
    .join('');

  const barSvgRows = snapshot.muscles
    .filter((m) => m.effectiveSets > 0)
    .slice(0, 10)
    .map((m, idx) => {
      const y = idx * 24 + 8;
      const max = Math.max(1, ...snapshot.muscles.map((x) => x.effectiveSets));
      const directW = Math.round((m.directSets / max) * 240);
      const effW = Math.round((m.effectiveSets / max) * 240);
      return `<g transform="translate(0,${y})">
        <text x="0" y="13" font-size="11" fill="#27272a">${escapeHtml(m.label)}</text>
        <rect x="110" y="3" width="${effW}" height="12" rx="3" fill="#a7f3d0" />
        <rect x="110" y="3" width="${directW}" height="12" rx="3" fill="#10b981" />
        <text x="${116 + effW}" y="13" font-size="10" fill="#52525b">${m.directSets}d / ${m.effectiveSets}e</text>
      </g>`;
    })
    .join('');

  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <title>${escapeHtml(title)}</title>
  <style>
    body { font-family: system-ui, -apple-system, sans-serif; color: #18181b; margin: 28px; }
    h1 { font-size: 20px; margin: 0 0 4px; }
    .sub { color: #52525b; font-size: 12px; margin-bottom: 18px; }
    .grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 10px; margin-bottom: 18px; }
    .kpi { border: 1px solid #e4e4e7; border-radius: 10px; padding: 10px; }
    .kpi .lbl { font-size: 10px; text-transform: uppercase; color: #71717a; }
    .kpi .val { font-size: 18px; font-weight: 700; margin-top: 2px; }
    table { width: 100%; border-collapse: collapse; font-size: 12px; margin-top: 12px; }
    th, td { border-bottom: 1px solid #e4e4e7; padding: 6px 8px; text-align: left; }
    th { font-size: 11px; color: #71717a; text-transform: uppercase; }
    @media print { body { margin: 12px; } }
  </style>
</head>
<body>
  <h1>${escapeHtml(title)}</h1>
  <div class="sub">Period: ${escapeHtml(snapshot.dateFrom)} to ${escapeHtml(snapshot.dateTo)} · ${escapeHtml(snapshot.comparison.periodLabel)} vs ${escapeHtml(snapshot.comparison.previousLabel)}</div>
  <div class="grid">
    <div class="kpi"><div class="lbl">Workouts</div><div class="val">${snapshot.output.totalWorkouts}</div></div>
    <div class="kpi"><div class="lbl">Direct Sets</div><div class="val">${snapshot.output.totalDirectSets}</div></div>
    <div class="kpi"><div class="lbl">Effective Sets</div><div class="val">${snapshot.output.totalEffectiveSets}</div></div>
    <div class="kpi"><div class="lbl">Volume Load</div><div class="val">${snapshot.output.totalVolumeKg.toLocaleString()} kg</div></div>
  </div>
  ${barSvgRows ? `<svg width="460" height="${Math.max(40, snapshot.muscles.filter((m) => m.effectiveSets > 0).slice(0, 10).length * 24 + 12)}">${barSvgRows}</svg>` : ''}
  <table>
    <thead>
      <tr>
        <th>Muscle</th>
        <th>Direct Sets</th>
        <th>Indirect Sets</th>
        <th>Effective Sets</th>
        <th>Frequency</th>
        <th>Volume</th>
        <th>Target (Direct)</th>
      </tr>
    </thead>
    <tbody>${muscleRows}</tbody>
  </table>
</body>
</html>`;
}
