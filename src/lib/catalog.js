// Build-time data layer. Joins the public video index with the per-page data from site.json
// (both produced by `npm run sync`). Nothing here is hand-written content.
import site from '../data/site.json';
import index from '../../public/video-index.json';
import { compact, plural, relative, longDate, shortTime, timecode } from './format.js';
import { UI, STRINGS } from '../i18n/strings.js';

export { site };

const byId = new Map(index.videos.map((v) => [v.id, v]));
const handleOf = new Map(); // channel id -> @handle (from the archive flags)
for (const f of site.videos.flags) {
  const v = byId.get(f.id);
  if (v && f.ch) handleOf.set(v.ci, '@' + f.ch);
}

export const titleOf = (v, lang) => v.tr?.[lang] || v.t;
export const video = (id) => byId.get(id);
export const allVideos = index.videos;

export const viewsLabel = (n, lang) => {
  const s = compact(n, lang);
  return UI[lang][`count.views.${plural(lang, n, s !== String(n))}`].replace('{n}', s);
};
export const countLabel = (n, lang, key) =>
  STRINGS[lang][`count.${key}.${plural(lang, n)}`]?.replace('{n}', String(n)) ?? String(n);

export function durationLabel(s, lang) {
  const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), sec = s % 60;
  const u = lang === 'ru' ? { h: 'ч', m: 'мин', s: 'с' } : { h: 'h', m: 'min', s: 'sec' };
  const parts = [h && `${h} ${u.h}`, m && `${m} ${u.m}`, (sec || (!h && !m)) && `${sec} ${u.s}`].filter(Boolean);
  return `${STRINGS[lang].duration}: ${parts.join(' ')}`;
}

export const thumbs = (id) => ({
  src: `https://i.ytimg.com/vi_webp/${id}/hqdefault.webp`,
  srcset: ['mq 320w', 'hq 480w', 'sd 640w', 'maxres 1280w']
    .map((x) => { const [q, w] = x.split(' '); return `https://i.ytimg.com/vi_webp/${id}/${q}default.webp ${w}`; })
    .join(', '),
  max: `https://i.ytimg.com/vi/${id}/maxresdefault.jpg`,
});

// Everything a card needs, already formatted for the language
export function card(id, lang) {
  const v = byId.get(id);
  if (!v) return null;
  const pf = v.pf === 1;
  const author = pf ? site.portfolio.authors[v.ci] : null;
  return {
    id,
    url: `https://www.youtube.com/watch?v=${id}`,
    title: titleOf(v, lang),
    channel: pf ? author?.name ?? v.c : handleOf.get(v.ci) ?? v.c,
    channelId: v.ci,
    portfolio: pf,
    author,
    seconds: v.s,
    time: shortTime(v.s),
    timecode: timecode(v.s),
    durationLabel: durationLabel(v.s, lang),
    views: v.n,
    viewsLabel: viewsLabel(v.n, lang),
    date: v.p,
    ago: relative(v.p, lang),
    longDate: longDate(v.p, lang),
    year: new Date(v.p).getFullYear(),
    hasThumb: !!v.th,
    live: !!v.lv,
    ...thumbs(id),
  };
}

// Videos page: archive items with their category/visibility flags, in the live page's order
export const archive = (lang) =>
  site.videos.flags.map((f) => ({ ...f, card: card(f.id, lang) })).filter((x) => x.card);

export const channelBy = (handle) => site.channels.find((c) => c.handle === handle);
