import { localDateKey } from './dates';

export interface GridDay { key: string; day: number; inMonth: boolean }

/** Monday-first weeks covering a month (only weeks that contain it). */
export function monthWeeks(year: number, month: number): GridDay[][] {
  const lead = (new Date(year, month, 1).getDay() + 6) % 7;
  const weeks: GridDay[][] = [];
  for (let w = 0; w < 6; w++) {
    const days = Array.from({ length: 7 }, (_, i) => {
      const d = new Date(year, month, 1 - lead + w * 7 + i);
      return { key: localDateKey(d), day: d.getDate(), inMonth: d.getMonth() === month };
    });
    if (days.some(d => d.inMonth)) weeks.push(days);
  }
  return weeks;
}

/** The seven keys (Monday first) of the week a day belongs to. */
export function weekKeys(d: Date): string[] {
  const lead = (d.getDay() + 6) % 7;
  return Array.from({ length: 7 }, (_, i) => localDateKey(new Date(d.getFullYear(), d.getMonth(), d.getDate() - lead + i)));
}
