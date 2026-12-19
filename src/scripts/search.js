// Search overlay: ported from the live site. Fuse.js fuzzy search over title / alt title /
// channel / description, same weights. Opens with the search button, "/" or Ctrl/Cmd+K.
import { lang as getLang, titleOf, loadIndex, ui, thumbUrl } from './data.js';
import { timecode, relative } from '../lib/format.js';

const dlg = document.querySelector('[data-search]');
if (dlg) {
  const input = dlg.querySelector('[data-search-input]');
  const list = dlg.querySelector('[data-search-results]');
  const heading = dlg.querySelector('[data-search-heading]');
  const empty = dlg.querySelector('[data-search-empty]');
  const status = dlg.querySelector('[data-search-status]');
  const lang = getLang();
  let search = null, all = [], shown = [], sel = -1, ready = null;

  const prepare = () =>
    (ready ??= Promise.all([loadIndex(), import('fuse.js')])
      .then(([idx, { default: Fuse }]) => {
        all = idx.videos;
        const fuse = new Fuse(all.map((v) => ({ ...v, title: titleOf(v, lang), alt: v.tr ? v.t : '' })), {
          keys: [{ name: 'title', weight: 0.6 }, { name: 'alt', weight: 0.3 }, { name: 'c', weight: 0.25 }, { name: 'd', weight: 0.15 }],
          threshold: 0.34, ignoreLocation: true, ignoreDiacritics: true, minMatchCharLength: 2,
        });
        search = (q) => fuse.search(q, { limit: 30 });
      })
      .catch((e) => { ready = null; throw e; }));

  const esc = (s) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

  function render(items, head) {
    shown = items;
    sel = items.length ? 0 : -1;
    heading.textContent = head;
    heading.hidden = !items.length;
    empty.hidden = items.length > 0 || !input.value.trim();
    list.innerHTML = items.map((v, i) => {
      const time = v.lv ? esc(ui('video.live')) : v.s > 0 ? `<span class="mono">${timecode(v.s)}</span>` : '';
      const meta = [v.pf ? `<span class="sr-tag">${esc(ui('portfolio.row'))}</span>` : '', esc(v.c), time, esc(relative(v.p, lang))].filter(Boolean).join(' · ');
      const img = v.th ? `<img src="${thumbUrl(v.id)}" alt="" width="128" height="72" loading="lazy" decoding="async">` : '';
      return `<li role="option" id="sr-${i}" data-id="${v.id}" aria-selected="${i === 0}">
        <span class="sr-thumb">${img}</span>
        <span><span class="sr-title">${esc(titleOf(v, lang))}</span><span class="sr-meta">${meta}</span></span>
      </li>`;
    }).join('');
    mark(false);
    status.textContent = input.value.trim() ? (items.length ? ui('search.found').replace('{n}', String(items.length)) : ui('search.empty')) : '';
  }
  function mark(scroll = true) {
    list.querySelectorAll('[role="option"]').forEach((li, i) => {
      li.setAttribute('aria-selected', String(i === sel));
      if (i === sel && scroll) li.scrollIntoView({ block: 'nearest' });
    });
    sel >= 0 ? input.setAttribute('aria-activedescendant', `sr-${sel}`) : input.removeAttribute('aria-activedescendant');
  }
  function update() {
    const q = input.value.trim();
    if (q) { if (search) render(search(q).map((r) => r.item), ui('search.results')); }
    else render(all.filter((v) => !v.sh && !v.pf).slice(0, 8), ui('search.recent'));
  }
  async function openSearch() {
    if (dlg.open) return;
    dlg.showModal();
    input.focus();
    input.select();
    try { await prepare(); update(); }
    catch {
      heading.hidden = true;
      empty.hidden = true;
      status.textContent = ui('search.error');
      list.innerHTML = `<li class="sr-error" style="display:block;padding:40px 12px;text-align:center;color:#333">${esc(ui('search.error'))}</li>`;
    }
  }
  function choose(id) {
    dlg.close();
    dispatchEvent(new CustomEvent('player:open', { detail: { id } }));
  }

  input.addEventListener('input', update);
  input.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      if (!shown.length) return;
      sel = (sel + (e.key === 'ArrowDown' ? 1 : -1) + shown.length) % shown.length;
      mark();
    } else if (e.key === 'Enter') {
      e.preventDefault();
      const v = shown[sel];
      if (v) choose(v.id);
    }
  });
  list.addEventListener('click', (e) => { const id = e.target.closest('[role="option"]')?.dataset.id; if (id) choose(id); });
  list.addEventListener('mousemove', (e) => {
    const li = e.target.closest('[role="option"]');
    const i = li ? Number(li.id.slice(3)) : -1;
    if (i >= 0 && i !== sel) { sel = i; mark(false); }
  });
  dlg.querySelector('[data-search-close]')?.addEventListener('click', () => dlg.close());
  dlg.addEventListener('click', (e) => { if (!dlg.querySelector('[data-search-panel]').contains(e.target)) dlg.close(); });
  document.addEventListener('click', (e) => { if (e.target?.closest('[data-search-open]')) { e.preventDefault(); openSearch(); } });
  for (const b of document.querySelectorAll('[data-search-open]')) {
    const warm = () => void prepare().catch(() => {});
    b.addEventListener('pointerenter', warm, { once: true });
    b.addEventListener('focus', warm, { once: true });
  }
  document.addEventListener('keydown', (e) => {
    const typing = !!e.target?.closest('input, textarea, select, [contenteditable="true"]');
    if ((e.ctrlKey || e.metaKey) && (e.code === 'KeyK' || e.key.toLowerCase() === 'k')) {
      e.preventDefault();
      dlg.open ? dlg.close() : openSearch();
    } else if ((e.key === '/' || e.code === 'Slash') && !typing && !e.ctrlKey && !e.metaKey && !e.altKey && !dlg.open) {
      e.preventDefault();
      openSearch();
    }
  });
}
