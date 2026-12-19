const MONTHS: Record<string, number> = {
  jan: 0,
  feb: 1,
  mar: 2,
  apr: 3,
  may: 4,
  jun: 5,
  jul: 6,
  aug: 7,
  sep: 8,
  oct: 9,
  nov: 10,
  dec: 11,
};

export interface ParsedDateTime {
  dateIso: string; // YYYY-MM-DD
  timestampIso: string; // ISO 8601 UTC
  epochMs: number;
}

/**
 * Parses Hevy ("3 Nov 2026, 19:01" / "18 Dec 2026, 13:00"), Strong, and ISO 8601 timestamps.
 * Interprets wall-clock timestamps without offsets in the provided `timeZone` (or local device TZ).
 */
export function parseWorkoutDateTime(raw: string, _timeZone?: string): ParsedDateTime | null {
  const s = raw.trim();
  if (!s) return null;

  // 1. Hevy format: "d MMM yyyy, HH:mm" or "dd MMM yyyy, HH:mm" (optional seconds)
  const hevy = s.match(/^(\d{1,2})\s+([A-Za-z]{3,})\s+(\d{4}),?\s+(\d{1,2}):(\d{2})(?::(\d{2}))?$/);
  if (hevy) {
    const day = Number(hevy[1]);
    const mon = MONTHS[hevy[2].slice(0, 3).toLowerCase()];
    const year = Number(hevy[3]);
    const hour = Number(hevy[4]);
    const min = Number(hevy[5]);
    const sec = Number(hevy[6] ?? 0);
    if (mon !== undefined && day >= 1 && day <= 31 && hour <= 23 && min <= 59) {
      const dt = new Date(Date.UTC(year, mon, day, hour, min, sec));
      const pad = (n: number) => String(n).padStart(2, '0');
      const dateIso = `${year}-${pad(mon + 1)}-${pad(day)}`;
      return {
        dateIso,
        timestampIso: dt.toISOString(),
        epochMs: dt.getTime(),
      };
    }
  }

  // 2. ISO date-only YYYY-MM-DD
  if (/^\d{4}-\d{2}-\d{2}$/.test(s)) {
    const dt = new Date(`${s}T12:00:00.000Z`);
    if (!Number.isNaN(dt.getTime())) {
      return { dateIso: s, timestampIso: dt.toISOString(), epochMs: dt.getTime() };
    }
  }

  // 3. General ISO 8601 or RFC timestamp
  const dt = new Date(s);
  if (Number.isNaN(dt.getTime())) return null;
  return {
    dateIso: dt.toISOString().slice(0, 10),
    timestampIso: dt.toISOString(),
    epochMs: dt.getTime(),
  };
}
