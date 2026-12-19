// In-site player: ported from the live site's PlayerModal script. Same behaviour:
// - any [data-video-id] link opens the player (modifier clicks still go to YouTube)
// - ?v=<id> deep links, back button closes, Up Next follows the clicked section's order
// - youtube-nocookie iframe with JS API state events for the tab title / console commands
import { ID_RE, lang as getLang, titleOf, loadIndex, findVideo, ui, viewsLabel, thumbUrl } from './data.js';
import { longDate, timecode } from '../lib/format.js';

const dlg = document.querySelector('[data-player]');
if (dlg) {
  const $ = (s) => dlg.querySelector(s);
  const frame = $('[data-player-frame]');
  const glow = $('[data-player-glow]');
  const titleEl = $('[data-player-title]');
  const metaEl = $('[data-player-meta]');
  const subBtn = $('[data-player-subscribe]');
  const subLabel = $('[data-player-subscribe-label]');
  const orderBtn = $('[data-player-order]');
  const credit = $('[data-player-credit]');
  const ytBtn = $('[data-player-youtube]');
  const nextBox = $('[data-player-next]');
  const nextList = $('[data-player-next-list]');
  const mainSub = dlg.dataset.mainSub ?? '';
  const lang = getLang();
  let pushed = false;
  let current = '';
  let queue = [];

  const ORIGIN = 'https://www.youtube-nocookie.com';
  const iframe = () => frame.querySelector('iframe');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');

  function setQueueFrom(el) {
    const scope = el?.closest('[data-row-track], [data-grid], [data-queue]');
    const ids = scope ? [...scope.querySelectorAll('[data-video-id]')].map((a) => a.dataset.videoId ?? '') : [];
    queue = [...new Set(ids.filter((id) => ID_RE.test(id)))];
  }

  async function fillNext(id) {
    nextBox.hidden = true;
    nextList.replaceChildren();
    try {
      const idx = await loadIndex();
      if (current !== id) return;
      const map = new Map(idx.videos.map((v) => [v.id, v]));
      const order = queue.length > 1 ? queue : idx.videos.filter((v) => !v.sh && !v.pf).map((v) => v.id);
      const at = order.indexOf(id);
      const next = (at >= 0 ? [...order.slice(at + 1), ...order.slice(0, at)] : order.filter((x) => x !== id))
        .map((x) => map.get(x)).filter(Boolean).slice(0, 4);
      for (const v of next) {
        const a = document.createElement('a');
        a.href = `https://www.youtube.com/watch?v=${v.id}`;
        a.dataset.videoId = v.id;
        const fr = document.createElement('span');
        fr.className = 'next-frame';
        if (v.th) {
          const img = document.createElement('img');
          Object.assign(img, { src: thumbUrl(v.id), alt: '', width: 320, height: 180, loading: 'lazy', decoding: 'async' });
          fr.append(img);
        }
        if (v.s > 0 && !v.lv) {
          const tc = document.createElement('span');
          tc.className = 'next-tc';
          tc.textContent = timecode(v.s);
          fr.append(tc);
        }
        const tt = document.createElement('span');
        tt.className = 'next-title';
        tt.textContent = titleOf(v, lang);
        a.append(fr, tt);
        const li = document.createElement('li');
        li.append(a);
        nextList.append(li);
      }
      nextBox.hidden = next.length === 0;
    } catch {
      nextBox.hidden = true;
    }
  }

  const urlWith = (id) => {
    const u = new URL(location.href);
    id ? u.searchParams.set('v', id) : u.searchParams.delete('v');
    return u;
  };

  async function fillMeta(id) {
    ytBtn.href = `https://www.youtube.com/watch?v=${id}`;
    titleEl.textContent = '';
    metaEl.textContent = '';
    credit.hidden = true;
    if (orderBtn) orderBtn.hidden = true;
    try {
      const v = await findVideo(id);
      if (current !== id) return;
      if (!v) { titleEl.textContent = ui('player.label'); subBtn.hidden = true; return; }
      titleEl.textContent = titleOf(v, lang);
      metaEl.textContent = [v.c, viewsLabel(v.n, lang), longDate(v.p, lang)].join(' · ');
      const pf = v.pf === 1;
      credit.hidden = !pf;
      if (pf) credit.textContent = ui('player.credit').replace('{c}', v.c).replace('{y}', String(new Date(v.p).getFullYear()));
      if (orderBtn) orderBtn.hidden = !pf;
      subBtn.hidden = false;
      const ghost = pf && !!orderBtn;
      subBtn.classList.toggle('btn--pink', !ghost);
      subBtn.classList.toggle('btn--ghost', ghost);
      subLabel.textContent = ui(pf ? 'player.subscribeMain' : 'hero.subscribe');
      subBtn.href = pf && mainSub ? mainSub : `https://www.youtube.com/channel/${v.ci}?sub_confirmation=1`;
      const f = iframe();
      if (f) f.title = titleEl.textContent;
      dispatchEvent(new CustomEvent('flyo:player-meta', { detail: { id, title: titleEl.textContent } }));
    } catch {
      titleEl.textContent = ui('player.label');
    }
  }

  // YouTube iframe API over postMessage
  const post = (f, msg) => f.contentWindow?.postMessage(JSON.stringify({ ...msg, id: 1, channel: 'widget' }), ORIGIN);
  const listen = (f) => [0, 400, 1200, 2500].forEach((ms) => setTimeout(() => iframe() === f && post(f, { event: 'listening' }), ms));
  addEventListener('message', (e) => {
    const f = iframe();
    if (!f || e.source !== f.contentWindow || e.origin !== ORIGIN || typeof e.data !== 'string') return;
    let data;
    try { data = JSON.parse(e.data); } catch { return; }
    const info = data.info;
    const state = data.event === 'onStateChange' ? info : typeof info === 'object' && info ? info.playerState : undefined;
    if (typeof state === 'number') dispatchEvent(new CustomEvent('flyo:player-state', { detail: { id: current, state } }));
  });
  addEventListener('flyo:player-command', (e) => {
    const { func, args = [] } = e.detail ?? {};
    const f = iframe();
    if (f && func) post(f, { event: 'command', func, args });
  });

  // FLIP: grow the player out of the clicked thumbnail
  function rectOf(el) {
    const r = (el.querySelector('.vcard__media, .next-frame, [data-flip]') ?? el.closest('[data-flip-root]')?.querySelector('[data-flip]'))?.getBoundingClientRect();
    return r && r.width > 0 && r.bottom > 0 && r.top < innerHeight ? r : undefined;
  }
  function animateIn(from) {
    if (reduced.matches) return;
    const to = frame.getBoundingClientRect();
    if (from && to.width > 0) {
      frame.animate(
        [{ transform: `translate(${from.left - to.left}px, ${from.top - to.top}px) scale(${from.width / to.width}, ${from.height / to.height})`, transformOrigin: '0 0' },
         { transform: 'none', transformOrigin: '0 0' }],
        { duration: 520, easing: 'cubic-bezier(0.16, 1, 0.3, 1)' }
      );
    }
    [dlg.querySelector('.pl__lcd'), nextBox].forEach((el, i) =>
      el?.animate([{ opacity: 0, transform: 'translateY(0.75rem)' }, { opacity: 1, transform: 'none' }], { duration: 380, delay: 160 + i * 90, easing: 'cubic-bezier(0.16, 1, 0.3, 1)', fill: 'backwards' })
    );
  }

  function open(id, { push = true, from } = {}) {
    if (!ID_RE.test(id)) return;
    if (push) dispatchEvent(new CustomEvent('flyo:video-select'));
    current = id;
    frame.innerHTML = '';
    glow.classList.remove('is-on');
    glow.style.backgroundImage = `url(https://i.ytimg.com/vi/${id}/mqdefault.jpg)`;
    requestAnimationFrame(() => glow.classList.add('is-on'));
    dispatchEvent(new CustomEvent('flyo:player-meta', { detail: { id, title: '' } }));
    const f = document.createElement('iframe');
    f.src = `${ORIGIN}/embed/${id}?autoplay=1&rel=0&playsinline=1&enablejsapi=1&origin=${encodeURIComponent(location.origin)}`;
    f.addEventListener('load', () => listen(f));
    f.title = ui('player.label');
    f.allow = 'accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share';
    f.allowFullscreen = true;
    f.referrerPolicy = 'strict-origin-when-cross-origin';
    frame.append(f);
    fillMeta(id);
    fillNext(id);
    dlg.querySelector('.pl__panel').scrollTop = 0;
    if (!dlg.open) {
      dlg.showModal();
      animateIn(from);
      dispatchEvent(new CustomEvent('flyo:player-open'));
    }
    if (push && new URL(location.href).searchParams.get('v') !== id) {
      history.pushState({ player: id }, '', urlWith(id));
      pushed = true;
    }
  }

  function cleanup() {
    if (dlg.open || !current) return;
    frame.innerHTML = '';
    glow.classList.remove('is-on');
    current = '';
    dispatchEvent(new CustomEvent('flyo:player-close'));
    if (new URL(location.href).searchParams.has('v')) {
      if (pushed && history.state?.player) { pushed = false; history.back(); }
      else history.replaceState(history.state, '', urlWith(null));
    }
  }
  function close() { if (dlg.open) dlg.close(); cleanup(); }

  dlg.addEventListener('cancel', () => setTimeout(cleanup, 0));
  dlg.addEventListener('close', cleanup);
  $('[data-player-close]')?.addEventListener('click', close);
  dlg.addEventListener('click', (e) => { if (!$('[data-player-panel]').contains(e.target)) close(); });

  document.addEventListener('click', (e) => {
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    const link = e.target?.closest('[data-video-id]');
    if (link && !dlg.contains(link)) setQueueFrom(link);
    const id = link?.dataset.videoId;
    if (id) { e.preventDefault(); open(id, { from: link ? rectOf(link) : undefined }); }
  });
  addEventListener('player:open', (e) => { const id = e.detail?.id; if (id) { queue = []; open(id); } });
  addEventListener('popstate', () => {
    const id = new URL(location.href).searchParams.get('v');
    if (id) { pushed = false; open(id, { push: false }); }
    else if (dlg.open) { pushed = false; close(); }
  });
  const initial = new URL(location.href).searchParams.get('v');
  if (initial) open(initial, { push: false });
}
