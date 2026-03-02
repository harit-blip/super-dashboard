export function formatDate(date: Date): string {
  return date.toISOString().split('T')[0];
}

export function subDays(date: Date, days: number): Date {
  const result = new Date(date);
  result.setDate(result.getDate() - days);
  return result;
}

export function addDays(date: Date, days: number): Date {
  const result = new Date(date);
  result.setDate(result.getDate() + days);
  return result;
}

export function daysBetween(start: Date, end: Date): number {
  const diffMs = end.getTime() - start.getTime();
  return Math.floor(diffMs / (1000 * 60 * 60 * 24));
}

export function startOfDay(date: Date): Date {
  const result = new Date(date);
  result.setHours(0, 0, 0, 0);
  return result;
}

export function endOfDay(date: Date): Date {
  const result = new Date(date);
  result.setHours(23, 59, 59, 999);
  return result;
}

export type DatePreset = {
  label: string;
  from: Date;
  to: Date;
};

export function getDatePresets(): DatePreset[] {
  const now = new Date();
  return [
    { label: 'Today', from: startOfDay(now), to: endOfDay(now) },
    { label: 'Yesterday', from: startOfDay(subDays(now, 1)), to: endOfDay(subDays(now, 1)) },
    { label: 'Last 7 days', from: startOfDay(subDays(now, 7)), to: endOfDay(now) },
    { label: 'Last 14 days', from: startOfDay(subDays(now, 14)), to: endOfDay(now) },
    { label: 'Last 30 days', from: startOfDay(subDays(now, 30)), to: endOfDay(now) },
    { label: 'Last 90 days', from: startOfDay(subDays(now, 90)), to: endOfDay(now) },
  ];
}
