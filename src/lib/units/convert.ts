export type UnitSystem = 'kg' | 'lb';

export const KG_TO_LB = 2.2046226218;
export const CM_TO_IN = 0.3937007874;

export function kgToDisplay(kg: number, units: UnitSystem): number {
  return units === 'lb' ? kg * KG_TO_LB : kg;
}

export function displayToKg(value: number, units: UnitSystem): number {
  return units === 'lb' ? value / KG_TO_LB : value;
}

export function formatWeight(kg: number, units: UnitSystem, decimals = 1): string {
  const v = kgToDisplay(kg, units);
  return `${v.toFixed(decimals)} ${units}`;
}

export function formatWeightDelta(deltaKg: number, units: UnitSystem, decimals = 2): string {
  const v = kgToDisplay(deltaKg, units);
  const sign = v > 0 ? '+' : '';
  return `${sign}${v.toFixed(decimals)} ${units}`;
}

export function cmToFtIn(cm: number): { feet: number; inches: number } {
  const totalIn = cm * CM_TO_IN;
  const feet = Math.floor(totalIn / 12);
  const inches = Math.round(totalIn - feet * 12);
  return inches === 12 ? { feet: feet + 1, inches: 0 } : { feet, inches };
}

export function ftInToCm(feet: number, inches: number): number {
  return (feet * 12 + inches) / CM_TO_IN;
}

export function circumferenceUnit(units: UnitSystem): 'cm' | 'in' {
  return units === 'lb' ? 'in' : 'cm';
}

export function cmToDisplay(cm: number, units: UnitSystem): number {
  return units === 'lb' ? cm * CM_TO_IN : cm;
}

export function displayToCm(value: number, units: UnitSystem): number {
  return units === 'lb' ? value / CM_TO_IN : value;
}

export function todayIso(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function addDaysIso(dateIso: string, delta: number): string {
  const [y, m, d] = dateIso.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + delta));
  return dt.toISOString().slice(0, 10);
}

export function formatShortDate(dateIso: string): string {
  const [y, m, d] = dateIso.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  return dt.toLocaleDateString(undefined, { month: 'short', day: 'numeric', timeZone: 'UTC' });
}

export function uuid(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === 'x' ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}
