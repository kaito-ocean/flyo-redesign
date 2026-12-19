// "~" console: ported from the live site's GameConsole. Same commands and texts.
import { loadIndex } from './data.js';
import { titleOf } from './data.js';
import { timecode } from '../lib/format.js';

const root = document.querySelector('[data-console]');
const cfg = JSON.parse(document.getElementById('console-config')?.textContent || '{}');
if (root && cfg.text) {
  const log = root.querySelector('[data-console-log]');
  const form = root.querySelector('[data-console-form]');
  const input = root.querySelector('[data-console-input]');
  const html = document.documentElement;
  const history = [];
  let hpos = 0, returnFocus = null;

  const fmt = (key, vars = {}) => Object.entries(vars).reduce((s, [k, v]) => s.replace(`{${k}}`, String(v)), cfg.text[key] ?? key);
  const print = (text, cls = '') => { const d = document.createElement('div'); if (cls) d.className = cls; d.textContent = text; log.append(d); log.scrollTop = log.scrollHeight; };
  const play = (id) => dispatchEvent(new CustomEvent('player:open', { detail: { id } }));
  const player = () => document.querySelector('dialog[data-player]');
  const cmd = (func, args = []) => dispatchEvent(new CustomEvent('flyo:player-command', { detail: { func, args } }));
  const go = (url) => { print(fmt('opening', { x: url })); setTimeout(() => (location.href = url), 250); };
  const truthy = (a) => a[0] === '1' || a[0]?.toLowerCase() === 'on';
  const needsPlayer = (fn) => () => (player()?.open ? fn() : print(fmt('notPlaying'), 'err'));

  let fpsEl = null, fpsRaf = 0;
  function fps(on) {
    cancelAnimationFrame(fpsRaf);
    fpsEl?.remove();
    fpsEl = null;
    if (!on) return;
    fpsEl = document.createElement('div');
    fpsEl.className = 'cs-fps';
    fpsEl.setAttribute('aria-hidden', 'true');
    document.body.append(fpsEl);
    let frames = 0, t0 = performance.now();
    const tick = (t) => {
      frames++;
      if (t - t0 >= 500) { fpsEl.textContent = `fps: ${Math.round((frames * 1000) / (t - t0))}`; frames = 0; t0 = t; }
      fpsRaf = requestAnimationFrame(tick);
    };
    fpsRaf = requestAnimationFrame(tick);
  }

  const maps = { home: cfg.links.home, videos: cfg.links.videos, portfolio: cfg.links.portfolio, socials: cfg.links.socials, faq: cfg.links.faq };
  const C = {
    help: () => print(cfg.text.help),
    clear: () => log.replaceChildren(),
    cls: () => log.replaceChildren(),
    quit: () => close(),
    exit: () => close(),
    retry: () => location.reload(),
    echo: (a) => print(a.join(' ')),
    say: (a) => print(`[${cfg.lang === 'ru' ? 'ВСЕ' : 'ALL'}] ${fmt('you')}: ${a.join(' ')}`),
    latest: () => { if (cfg.latest) { close(); play(cfg.latest); } },
    random: async () => {
      print(fmt('random'));
      try {
        const pool = (await loadIndex()).videos.filter((v) => !v.sh && !v.lv);
        const v = pool[Math.floor(Math.random() * pool.length)];
        if (v) { close(); play(v.id); }
      } catch { print('error', 'err'); }
    },
    play: async (a) => {
      const q = a.join(' ').trim().toLowerCase();
      if (!q) { player()?.open ? (cmd('playVideo'), print(fmt('resumed'))) : print(fmt('usage', { u: 'play <...>' }), 'err'); return; }
      try {
        const idx = await loadIndex();
        const words = q.split(/\s+/);
        const hay = (v) => `${titleOf(v, cfg.lang)} ${v.t}`.toLowerCase();
        const v = idx.videos.find((x) => hay(x).includes(q)) ?? idx.videos.find((x) => words.every((w) => hay(x).includes(w)));
        if (!v) { print(fmt('notFound', { q }), 'err'); return; }
        print(fmt('playing', { t: titleOf(v, cfg.lang) }));
        close();
        play(v.id);
      } catch { print('error', 'err'); }
    },
    pause: needsPlayer(() => { cmd('pauseVideo'); print(fmt('paused')); }),
    resume: needsPlayer(() => { cmd('playVideo'); print(fmt('resumed')); }),
    stop: needsPlayer(() => { player()?.querySelector('[data-player-close]')?.click(); print(fmt('stopped')); }),
    volume: (a) => {
      const n = Number(a[0]);
      if (!a[0] || !Number.isFinite(n)) return print(fmt('usage', { u: 'volume 0-100' }), 'err');
      needsPlayer(() => {
        const v = Math.max(0, Math.min(100, Math.round(n)));
        cmd(v > 0 ? 'unMute' : 'mute');
        cmd('setVolume', [v]);
        print(fmt('volume', { n: v }));
      })();
    },
    map: (a) => { const k = (a[0] ?? '').toLowerCase(); maps[k] ? go(maps[k]) : print(fmt('mapUnknown', { x: k || '?' }), 'err'); },
    edits: () => go(cfg.links.edits),
    videos: () => go(cfg.links.videos),
    portfolio: () => go(cfg.links.portfolio),
    socials: () => go(cfg.links.socials),
    faq: () => go(cfg.links.faq),
    subs: () => cfg.subs.forEach((s) => print(s)),
    status: async () => {
      const rows = [['hostname', location.host], ['version', cfg.version], ['map', location.pathname]];
      try {
        const idx = await loadIndex();
        const own = idx.videos.filter((v) => !v.pf && !v.lv);
        rows.push(['videos', `${own.length} (+${idx.videos.length - own.length} portfolio)`]);
        rows.push(['runtime', `${timecode(own.reduce((s, v) => s + v.s, 0))} ${fmt('runtime')}`]);
      } catch {}
      rows.push(['players', `1 (${fmt('you')})`]);
      for (const [k, v] of rows) print(`${k.padEnd(9)}: ${v}`);
    },
    twitch: () => {
      if (!cfg.links.twitch) return;
      const live = document.querySelector('[data-twitch-live]:not([hidden])');
      print(fmt(live ? 'twitchLive' : 'twitchOff'));
      window.open(cfg.links.twitch, '_blank', 'noopener');
    },
    connect: (a) => {
      if ((a[0] ?? '').toLowerCase() === 'flyo' && cfg.links.contact) { print(fmt('opening', { x: 'Telegram' })); window.open(cfg.links.contact, '_blank', 'noopener'); }
      else print(fmt('unknown', { cmd: ['connect', ...a].join(' ') }), 'err');
    },
    lang: (a) => {
      const l = (a[0] ?? '').toLowerCase();
      if (l === 'ru' || l === 'en') { try { localStorage.setItem('lang', l); } catch {} go(l === 'ru' ? cfg.links.langRu : cfg.links.langEn); }
      else print(fmt('usage', { u: 'lang ru|en' }), 'err');
    },
    sound: (a) => { const s = window.flyoSound; if (s) print(fmt(s(a.length ? truthy(a) : undefined) ? 'soundOn' : 'soundOff')); },
    intro: () => { const f = window.flyoIntro; if (f) { close(); setTimeout(f, 240); } },
    cl_showfps: (a) => { const on = truthy(a); fps(on); print(fmt('fps', { n: +!!on })); },
    crosshair: (a) => { const on = a.length ? truthy(a) : !html.classList.contains('cs-crosshair'); html.classList.toggle('cs-crosshair', on); print(fmt('crosshair', { n: +!!on })); },
    sv_gravity: (a) => { const zero = Number(a[0] ?? 800) === 0; html.classList.toggle('zero-g', zero); print(fmt(zero ? 'gravityZero' : 'gravityNormal')); },
    sv_cheats: () => print(fmt('cheats')),
    noclip: () => print(fmt('noclip')),
    kill: () => print(fmt('kill')),
    god: () => print(fmt('god')),
    give: (a) => print(fmt('give', { x: a[0] || 'weapon_awp' })),
    bind: () => print(fmt('bind')),
    disconnect: () => { print(fmt('disconnect')); setTimeout(() => go(maps.home), 900); },
    find: (a) => {
      const q = (a[0] ?? '').toLowerCase();
      const hits = Object.keys(C).filter((k) => k.includes(q));
      q && hits.length ? print(hits.join('  ')) : print(fmt('findNone', { q: q || '?' }), 'err');
    },
  };

  function run(line) {
    const s = line.trim();
    if (!s) return;
    print(`> ${s}`, 'cmd');
    history.push(s);
    hpos = history.length;
    const [name = '', ...args] = s.split(/\s+/);
    const fn = C[name.toLowerCase()];
    fn ? fn(args) : print(fmt('unknown', { cmd: name }), 'err');
  }
  function complete() {
    const v = input.value.trimStart();
    if (!v || v.includes(' ')) return;
    const hits = Object.keys(C).filter((k) => k.startsWith(v.toLowerCase()));
    if (hits.length === 1) input.value = `${hits[0]} `;
    else if (hits.length > 1) {
      print(hits.join('  '));
      let p = hits[0];
      for (const h of hits) while (!h.startsWith(p)) p = p.slice(0, -1);
      input.value = p;
    }
  }
  function open() {
    returnFocus = document.activeElement;
    root.hidden = false;
    if (!log.childElementCount) print(fmt('hint'));
    requestAnimationFrame(() => { root.classList.add('is-open'); input.focus(); });
  }
  function close() {
    root.classList.remove('is-open');
    setTimeout(() => { if (!root.classList.contains('is-open')) root.hidden = true; }, 230);
    if (returnFocus instanceof HTMLElement) returnFocus.focus();
  }

  form.addEventListener('submit', (e) => { e.preventDefault(); run(input.value); input.value = ''; });
  input.addEventListener('keydown', (e) => {
    if (e.key === 'Tab' && !e.shiftKey) { e.preventDefault(); complete(); }
    else if (e.key === 'ArrowUp' && history.length) { e.preventDefault(); hpos = Math.max(0, hpos - 1); input.value = history[hpos] ?? ''; }
    else if (e.key === 'ArrowDown' && history.length) { e.preventDefault(); hpos = Math.min(history.length, hpos + 1); input.value = history[hpos] ?? ''; }
  });
  document.addEventListener('keydown', (e) => {
    const isOpen = root.classList.contains('is-open');
    if (e.code === 'Backquote' && !e.ctrlKey && !e.metaKey && !e.altKey) {
      const tg = e.target;
      if (tg && tg !== input && (tg.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(tg.tagName))) return;
      e.preventDefault();
      isOpen ? close() : open();
    } else if (e.key === 'Escape' && isOpen) { e.preventDefault(); close(); }
  });
}
