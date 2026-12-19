// Site-wide behaviour: reveal-on-scroll, mobile menu, language memory, decorative window close,
// hero parallax, Twitch live badge, interface sounds, tab title / favicon while a video plays.
import { ui, asset } from './data.js';

const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const finePointer = matchMedia('(hover: hover) and (pointer: fine)');

/* ---------- reveal */
{
  const els = document.querySelectorAll('[data-reveal],[data-reveal-group]');
  const show = (el) => {
    if (el.hasAttribute('data-reveal-group')) {
      [...el.children].forEach((c, i) => c.style.setProperty('--i', Math.min(i, 10)));
      setTimeout(() => el.classList.add('is-done'), 1000);
    }
    el.classList.add('is-in');
  };
  if (!('IntersectionObserver' in window)) els.forEach(show);
  else {
    const io = new IntersectionObserver(
      (entries) => entries.forEach((e) => { if (e.isIntersecting) { show(e.target); io.unobserve(e.target); } }),
      { rootMargin: '0px 0px -6% 0px', threshold: 0.05 }
    );
    els.forEach((el) => io.observe(el));
  }
}

/* ---------- language memory */
document.addEventListener('click', (e) => {
  const a = e.target?.closest?.('[data-lang-switch]');
  if (a) try { localStorage.setItem('lang', a.dataset.langSwitch ?? ''); } catch {}
});

/* ---------- mobile menu */
{
  const menu = document.getElementById('mobile-menu');
  const btn = document.querySelector('[data-menu-open]');
  if (menu && btn) {
    btn.addEventListener('click', () => { menu.showModal(); btn.setAttribute('aria-expanded', 'true'); });
    menu.querySelector('[data-menu-close]')?.addEventListener('click', () => menu.close());
    menu.addEventListener('close', () => btn.setAttribute('aria-expanded', 'false'));
    menu.addEventListener('click', (e) => {
      if (e.target.closest('a') || e.target === menu) menu.close();
    });
    matchMedia('(min-width: 48rem)').addEventListener('change', (m) => m.matches && menu.open && menu.close());
  }
}

/* ---------- decorative windows: a working close/"No" button just hides the window */
document.addEventListener('click', (e) => {
  const b = e.target?.closest?.('[data-win-close]');
  if (!b) return;
  const win = b.closest('[data-win]') ?? b.closest('.win');
  if (win) win.hidden = true;
});

/* ---------- collage parallax (pointer only, tiny amplitude) */
for (const el of document.querySelectorAll('[data-parallax-root]')) {
  let raf = 0;
  el.addEventListener('pointermove', (e) => {
    if (e.pointerType !== 'mouse' || !finePointer.matches || reduced.matches) return;
    const r = el.getBoundingClientRect();
    const x = ((e.clientX - r.left) / r.width) * 2 - 1;
    const y = ((e.clientY - r.top) / r.height) * 2 - 1;
    cancelAnimationFrame(raf);
    raf = requestAnimationFrame(() => { el.style.setProperty('--mx', x.toFixed(3)); el.style.setProperty('--my', y.toFixed(3)); });
  }, { passive: true });
  el.addEventListener('pointerleave', () => { el.style.setProperty('--mx', '0'); el.style.setProperty('--my', '0'); });
}

/* ---------- Twitch live badge (cached 2 min per tab) */
{
  const TTL = 120000;
  const badges = [...document.querySelectorAll('[data-twitch-live]')];
  const user = badges.find((b) => b.dataset.twitchLive)?.dataset.twitchLive;
  const show = (uptime) => badges.forEach((b) => { b.hidden = false; b.title = uptime; });
  (async () => {
    if (!user) return;
    const key = `twitch-live:${user}`;
    try {
      const c = JSON.parse(sessionStorage.getItem(key) ?? 'null');
      if (c && Date.now() - c.t < TTL) { if (c.uptime) show(c.uptime); return; }
    } catch {}
    try {
      const r = await fetch(`https://decapi.me/twitch/uptime/${encodeURIComponent(user)}`, { credentials: 'omit' });
      if (!r.ok) return;
      const txt = (await r.text()).trim();
      const uptime = /\d/.test(txt) && !/offline|not found|error|invalid/i.test(txt) ? txt : null;
      try { sessionStorage.setItem(key, JSON.stringify({ t: Date.now(), uptime })); } catch {}
      if (uptime) show(uptime);
    } catch {}
  })();
}

/* ---------- interface sounds (off by default; console: sound 1) */
{
  const KEY = 'flyo-sound-v2';
  const FILES = { hover: asset('sounds/hover.mp3'), select: asset('sounds/select.mp3'), close: asset('sounds/close.mp3'), on: asset('sounds/on.mp3') };
  const VOL = { hover: 0.06, select: 0.08, close: 0.09, on: 0.1 };
  let on = false, ctx = null, loading = null;
  const buffers = new Map();
  try { on = localStorage.getItem(KEY) === '1'; } catch {}
  const audio = () => {
    if (!ctx) { const A = window.AudioContext ?? window.webkitAudioContext; if (!A) return null; ctx = new A(); }
    if (ctx.state === 'suspended') ctx.resume();
    return ctx;
  };
  const load = () => {
    const c = audio();
    if (!c) return Promise.resolve();
    loading ??= Promise.all(Object.keys(FILES).map(async (k) => {
      try { const r = await fetch(FILES[k]); buffers.set(k, await c.decodeAudioData(await r.arrayBuffer())); } catch {}
    })).then(() => undefined);
    return loading;
  };
  const STEPS = [-5, -3, 0, 2, 4, 7, 9];
  let last = -1;
  const pitch = () => {
    let i = Math.floor(Math.random() * STEPS.length);
    if (i === last) i = (i + 1 + Math.floor(Math.random() * (STEPS.length - 1))) % STEPS.length;
    last = i;
    return 2 ** (STEPS[i] / 12);
  };
  const play = (name, rate = 1) => {
    if (!on) return;
    const c = audio(), b = buffers.get(name);
    if (!c || !b) { load(); return; }
    const src = c.createBufferSource(), g = c.createGain();
    g.gain.value = VOL[name];
    src.buffer = b;
    src.playbackRate.value = rate;
    src.connect(g).connect(c.destination);
    src.start();
  };
  window.flyoSound = (next = !on) => {
    on = next;
    try { localStorage.setItem(KEY, on ? '1' : '0'); } catch {}
    if (on) load().then(() => play('on'));
    return on;
  };
  let hovered = null, lastT = 0;
  document.addEventListener('pointerover', (e) => {
    if (!on || e.pointerType !== 'mouse') return;
    const card = e.target?.closest?.('.vcard') ?? null;
    if (card === hovered) return;
    hovered = card;
    if (!card) return;
    const now = performance.now();
    if (now - lastT < 70) return;
    lastT = now;
    play('hover', pitch());
  });
  addEventListener('flyo:video-select', () => play('select'));
  addEventListener('flyo:player-close', () => play('close'));
  if (on) {
    const warm = () => void load();
    addEventListener('pointerdown', warm, { once: true });
    addEventListener('keydown', warm, { once: true });
  }
}

/* ---------- tab title + blinking REC favicon while the player is open */
{
  const site = document.querySelector('meta[property="og:site_name"]')?.getAttribute('content') || 'flyo';
  const base = document.title;
  let open = false, playing = false, title = '';
  const render = () => {
    let t = base;
    if (open && title) t = playing ? `● REC - ${title}` : `❚❚ ${title}`;
    else if (open && playing) t = `● REC - ${site}`;
    if (document.hidden && !(open && playing)) t = open && title ? `❚❚ ${title}` : `⏸ ${ui('tab.paused')} - ${site}`;
    if (document.title !== t) document.title = t;
  };
  const ICON = '<rect width="64" height="64" rx="12" fill="#101010"/><path fill="#f5f3f1" d="M22 13h21v7.5H30.5v8.5H41v7H30.5V51H22z"/>';
  const DOT = '<circle cx="50" cy="14" r="10" fill="#f044a1" stroke="#101010" stroke-width="3"/>';
  const svg = (dot) => `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">${ICON}${dot ? DOT : ''}</svg>`)}`;
  const originals = [...document.querySelectorAll('link[rel="icon"]')];
  let rec = null, timer = 0, blink = true;
  const favicon = (on) => {
    if (on && !rec) {
      originals.forEach((l) => l.remove());
      rec = document.createElement('link');
      rec.rel = 'icon';
      rec.type = 'image/svg+xml';
      rec.href = svg(true);
      document.head.append(rec);
      timer = setInterval(() => { blink = !blink; if (rec) rec.href = svg(blink); }, 800);
    } else if (!on && rec) {
      clearInterval(timer);
      rec.remove();
      rec = null;
      document.head.append(...originals);
    }
  };
  const sync = () => { render(); favicon(open && playing); };
  addEventListener('flyo:player-meta', (e) => { if (!open) playing = true; open = true; title = e.detail?.title ?? ''; sync(); });
  addEventListener('flyo:player-state', (e) => { const s = e.detail?.state; if (s !== 3) { playing = s === 1; sync(); } });
  addEventListener('flyo:player-close', () => { open = false; playing = false; title = ''; sync(); });
  document.addEventListener('visibilitychange', render);
}
