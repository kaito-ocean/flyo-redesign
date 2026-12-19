// Shared client helpers (ported from the live site's video-index module).
import { compact, plural } from '../lib/format.js';

const BASE = (import.meta.env.BASE_URL || '/').replace(/\/?$/, '/');
export const asset = (p) => BASE + p;

export const ID_RE = /^[A-Za-z0-9_-]{11}$/;
export const lang = () => (document.documentElement.lang === 'en' ? 'en' : 'ru');
export const titleOf = (v, l) => v.tr?.[l] || v.t;

let indexPromise = null;
export function loadIndex() {
  indexPromise ??= fetch(asset('video-index.json'), { credentials: 'omit' }).then((r) => {
    if (!r.ok) throw Error(`video-index: HTTP ${r.status}`);
    return r.json();
  });
  indexPromise.catch(() => (indexPromise = null));
  return indexPromise;
}
export const findVideo = async (id) => (await loadIndex()).videos.find((v) => v.id === id);

let strings = null;
export function ui(key) {
  strings ??= JSON.parse(document.getElementById('ui-strings')?.textContent || '{}');
  return strings[key] ?? key;
}
export function viewsLabel(n, l) {
  const s = compact(n, l);
  return ui(`count.views.${plural(l, n, s !== String(n))}`).replace('{n}', s);
}
export const thumbUrl = (id, q = 'mq') => `https://i.ytimg.com/vi/${id}/${q}default.jpg`;
