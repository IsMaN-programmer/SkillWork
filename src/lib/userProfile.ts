import type { UserSettings } from '@/components/UserSettingsProvider';

export function getDisplayName(email: string): string {
  const base = email.split('@')[0] || 'user';
  if (!base) return 'User';
  return base.charAt(0).toUpperCase() + base.slice(1);
}

export function getProfileDisplayName(email: string, settings?: UserSettings | null): string {
  if (settings?.firstName && settings?.lastName) {
    return `${settings.firstName} ${settings.lastName}`;
  }
  return settings?.nickname || getDisplayName(email);
}

export function getProfileRating(settings?: UserSettings | null): number {
  const total = settings?.ratingTotal ?? 0;
  const count = settings?.ratingCount ?? 0;
  if (count <= 0) return 4.5;
  return Math.min(5, Math.max(1, total / count));
}

function hashString(value: string): number {
  let hash = 0;
  for (let i = 0; i < value.length; i += 1) {
    hash = (hash << 5) - hash + value.charCodeAt(i);
    hash |= 0;
  }
  return Math.abs(hash);
}

export function getAvatarDataUrl(seed: string): string {
  const palette = ['#0ea5e9', '#14b8a6', '#f97316', '#6366f1', '#ec4899', '#16a34a'];
  const hash = hashString(seed || 'user');
  const bg = palette[hash % palette.length];
  const initials = getDisplayName(seed)
    .replace(/[^a-zA-Z0-9а-яА-Я]/g, '')
    .slice(0, 2)
    .toUpperCase() || 'U';

  const svg = `<svg xmlns='http://www.w3.org/2000/svg' width='80' height='80' viewBox='0 0 80 80'>` +
    `<rect width='80' height='80' rx='16' fill='${bg}' />` +
    `<text x='40' y='46' text-anchor='middle' font-family='Inter, Arial, sans-serif' font-size='28' fill='white' font-weight='700'>${initials}</text>` +
    `</svg>`;

  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

export function getProfileAvatar(email: string, settings?: UserSettings | null): string {
  return settings?.avatar || getAvatarDataUrl(email);
}
