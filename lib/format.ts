import type { LocaleText } from '@/types/db';

export function pickLocaleText(t: LocaleText, locale: string, fallback = 'fr'): string {
  return (t as any)[locale] ?? (t as any)[fallback] ?? (t as any)['en'] ?? Object.values(t)[0] ?? '';
}

export function formatKm(km: number): string {
  return km.toFixed(km >= 100 ? 0 : 1);
}

export function formatM(m: number): string {
  return Math.round(m).toString();
}
