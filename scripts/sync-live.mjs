// Snapshot the real content of flyo405.com into src/data/site.json + public/video-index.json.
//
// The live site is the source of truth for content. This redesign has no access to the
// original build pipeline (which fetches from YouTube), so this script reads the published
// pages and the public video index and stores the data exactly as published. Run it again
// (`npm run sync`) to refresh numbers, or replace it with the original repo's data loader.
import { writeFile, mkdir } from 'node:fs/promises';
import { parse } from 'node-html-parser';

const ORIGIN = 'https://flyo405.com';
const UA = { 'user-agent': 'flyo-redesign-sync' };

const get = async (path, type = 'text') => {
  const r = await fetch(ORIGIN + path, { headers: UA });
  if (!r.ok) throw new Error(`${path}: HTTP ${r.status}`);
  return type === 'json' ? r.json() : r.text();
};

// "13.9K subscribers" -> 13900, "638 subscribers" -> 638, "239.4K views" -> 239400
const compact = (s) => {
  const m = String(s).replace(/,/g, '').match(/([\d.]+)\s*([KMB])?/i);
  if (!m) return 0;
  const mult = { K: 1e3, M: 1e6, B: 1e9 }[(m[2] || '').toUpperCase()] || 1;
  return Math.round(parseFloat(m[1]) * mult);
};
const idOf = (a) => a?.getAttribute('data-video-id');
const text = (el) => el?.childNodes.filter((n) => n.nodeType === 3).map((n) => n.text).join('').trim();
const avatar = (img) => img?.getAttribute('src')?.replace(/=s\d+-/, '=s176-') ?? null;

const [index, home, videos, portfolio, socials] = await Promise.all([
  get('/video-index.json', 'json'),
  get('/en/'),
  get('/en/videos/'),
  get('/en/portfolio/'),
  get('/en/socials/'),
]);

// ---------- Videos page: per-item flags that decide category / visibility
const vDoc = parse(videos);
const flags = vDoc.querySelectorAll('[data-item]').map((el) => ({
  id: idOf(el.querySelector('[data-video-id]')),
  ch: el.getAttribute('data-ch'),
  cats: (el.getAttribute('data-cats') || '').split(' ').filter(Boolean),
  own: el.getAttribute('data-own') === '1',
  short: el.getAttribute('data-short') === '1',
}));
const videosCfg = {
  pageSize: Number(vDoc.querySelector('[data-videos]').getAttribute('data-page')) || 24,
  hideShorts: vDoc.querySelector('[data-videos]').getAttribute('data-hide-shorts') === '1',
  categories: vDoc.querySelectorAll('[data-cat]').map((a) => a.getAttribute('data-cat')),
  channels: vDoc.querySelectorAll('[data-ch-select] option').map((o) => o.getAttribute('value')).filter(Boolean),
};

// ---------- Homepage
const hDoc = parse(home);
const heroId = idOf(hDoc.querySelector('main section [data-video-id]'));
const rows = {};
for (const sec of hDoc.querySelectorAll('section[data-row]')) {
  const key = sec.querySelector('h2').getAttribute('id').replace(/-title$/, '');
  rows[key] = sec.querySelectorAll('[data-row-track] [data-video-id]').map(idOf);
}
const workedWith = hDoc
  .querySelectorAll('#order-title ~ * li a, section:has(#order-title) li a')
  .map((a) => ({ name: text(a), url: a.getAttribute('href'), avatar: avatar(a.querySelector('img')) }));
const contact = hDoc.querySelector('[data-player]').getAttribute('data-contact');
const mainSub = hDoc.querySelector('[data-player]').getAttribute('data-main-sub');
const channels = hDoc.querySelectorAll('section:has(#channels-title) article').map((art) => {
  const a = art.querySelector('h3 a');
  const ps = art.querySelectorAll('p');
  const stats = ps[1].text.split('·');
  return {
    name: text(a),
    url: a.getAttribute('href'),
    handle: ps[0].text.trim(),
    subscribers: compact(stats[0]),
    videoCount: compact(stats[1]),
    avatar: avatar(art.querySelector('img')),
    subscribe: art.querySelector('a[href*="sub_confirmation"]').getAttribute('href'),
  };
});
const cfg = JSON.parse(hDoc.querySelector('#console-config').text);
const twitchUser = hDoc.querySelector('[data-twitch-live]').getAttribute('data-twitch-live');

// ---------- Portfolio
const pDoc = parse(portfolio);
const featuredId = idOf(pDoc.querySelector('main section [data-video-id]'));
const clients = pDoc.querySelectorAll('section:has(#clients-title) li a').map((a) => {
  const spans = a.querySelectorAll('span').filter((s) => !s.querySelector('span')).map((s) => s.text.trim()).filter((t) => t && !/new tab/.test(t));
  const meta = spans.find((t) => t.startsWith('@')) || '';
  return {
    name: spans[0],
    url: a.getAttribute('href'),
    handle: meta.split('·')[0].trim(),
    subscribers: compact(meta.split('·')[1] || ''),
    avatar: avatar(a.querySelector('img')),
  };
});
const authors = {};
for (const item of pDoc.querySelectorAll('[data-portfolio] [data-item]')) {
  const ci = item.getAttribute('data-author');
  const img = item.querySelector('img[data-initial]');
  const name = item.querySelector('img[data-initial] + span')?.text.replace(/^For\s*/, '').trim();
  authors[ci] = { name, avatar: avatar(img) };
}
const portfolioOrder = pDoc.querySelectorAll('[data-portfolio] [data-item] [data-video-id]').map(idOf);
const portfolioAuthorOrder = pDoc.querySelectorAll('[data-author-select] option').map((o) => o.getAttribute('value')).filter(Boolean);

// ---------- Socials (order + destinations)
const sDoc = parse(socials);
const socialLinks = sDoc.querySelectorAll('main ul li > a').map((a) => a.getAttribute('href'));

const site = {
  syncedAt: new Date().toISOString(),
  sourceVersion: cfg.version,
  contact,
  mainSubscribe: mainSub,
  twitchUser,
  links: { twitch: cfg.links.twitch },
  heroId,
  rows,
  videos: { ...videosCfg, flags },
  workedWith,
  channels,
  portfolio: { featuredId, order: portfolioOrder, authorOrder: portfolioAuthorOrder, authors, clients },
  socials: socialLinks,
};

await mkdir(new URL('../src/data/', import.meta.url), { recursive: true });
await mkdir(new URL('../public/', import.meta.url), { recursive: true });
await writeFile(new URL('../src/data/site.json', import.meta.url), JSON.stringify(site, null, 2) + '\n');
await writeFile(new URL('../public/video-index.json', import.meta.url), JSON.stringify(index));
console.log(
  `synced: ${index.videos.length} indexed videos, ${flags.length} archive items, ` +
    `${portfolioOrder.length} portfolio, ${channels.length} channels, ${socialLinks.length} socials`
);
