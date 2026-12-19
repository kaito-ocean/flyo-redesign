// Ported 1:1 from the live site's format module so numbers, durations and dates read exactly the same.
const locale = (lang) => (lang === 'ru' ? 'ru-RU' : 'en-US');

export const compact = (n, lang) =>
  new Intl.NumberFormat(locale(lang), { notation: 'compact', maximumFractionDigits: 1 }).format(n);

export const timecode = (s) =>
  [Math.floor(s / 3600), Math.floor((s % 3600) / 60), s % 60].map((x) => String(x).padStart(2, '0')).join(':');

// Card badge: 9:46, 1:02:03
export const shortTime = (s) => {
  const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), sec = String(s % 60).padStart(2, '0');
  return h ? `${h}:${String(m).padStart(2, '0')}:${sec}` : `${m}:${sec}`;
};

export function relative(iso, lang, now = Date.now()) {
  const days = Math.round((now - new Date(iso).getTime()) / 864e5);
  if (days < 7) return new Intl.RelativeTimeFormat(locale(lang), { numeric: 'auto' }).format(-days, 'day');
  const f = new Intl.RelativeTimeFormat(locale(lang), { numeric: 'always' });
  if (days < 30) return f.format(-Math.floor(days / 7), 'week');
  if (days < 365) return f.format(-Math.floor(days / 30), 'month');
  return f.format(-Math.floor(days / 365), 'year');
}

export const longDate = (iso, lang) =>
  new Intl.DateTimeFormat(locale(lang), { day: 'numeric', month: 'long', year: 'numeric' }).format(new Date(iso));

export function plural(lang, n, isCompact = false) {
  if (isCompact && n >= 1e3) return 'many';
  const r = new Intl.PluralRules(locale(lang)).select(n);
  return r === 'one' || r === 'few' || r === 'many' ? r : 'other';
}
