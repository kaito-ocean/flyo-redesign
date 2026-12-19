// Videos archive filters: ported from the live site. Category (?cat), channel (?ch), sort (?sort),
// URL kept in sync with replaceState, 24 per page + "Show more" + auto-load near the end.
const SORTS = ['new', 'old', 'views', 'long', 'short'];
const root = document.querySelector('[data-videos]');
if (root) {
  const grid = root.querySelector('[data-grid]');
  const items = [...grid.querySelectorAll('[data-item]')];
  const cats = [...root.querySelectorAll('[data-cat]')];
  const chSel = root.querySelector('[data-ch-select]');
  const sortSel = root.querySelector('[data-sort-select]');
  const count = root.querySelector('[data-count]');
  const empty = root.querySelector('[data-empty]');
  const more = root.querySelector('[data-more]');
  const sentinel = root.querySelector('[data-sentinel]');
  const PAGE = Number(root.dataset.page) || 24;
  const hideShorts = root.dataset.hideShorts === '1';
  const locale = document.documentElement.lang === 'en' ? 'en-US' : 'ru-RU';
  const validCats = new Set(cats.map((a) => a.dataset.cat ?? ''));
  const validCh = new Set([...chSel.options].map((o) => o.value));
  let state = { cat: '', ch: '', sort: 'new' };
  let list = [];
  let limit = PAGE;

  function readUrl() {
    const p = new URL(location.href).searchParams;
    const cat = p.get('cat') ?? '', ch = p.get('ch') ?? '', sort = p.get('sort') ?? 'new';
    state = { cat: validCats.has(cat) ? cat : '', ch: validCh.has(ch) ? ch : '', sort: SORTS.includes(sort) ? sort : 'new' };
  }
  function writeUrl() {
    const u = new URL(location.href);
    for (const [k, v, def] of [['cat', state.cat, ''], ['ch', state.ch, ''], ['sort', state.sort, 'new']]) v && v !== def ? u.searchParams.set(k, v) : u.searchParams.delete(k);
    if (u.href !== location.href) history.replaceState(history.state, '', u);
  }
  const num = (el, k) => Number(el.dataset[k]) || 0;
  const compare = {
    new: (a, b) => (b.dataset.date ?? '').localeCompare(a.dataset.date ?? ''),
    old: (a, b) => (a.dataset.date ?? '').localeCompare(b.dataset.date ?? ''),
    views: (a, b) => num(b, 'views') - num(a, 'views'),
    long: (a, b) => num(b, 'dur') - num(a, 'dur'),
    short: (a, b) => num(a, 'dur') - num(b, 'dur'),
  };
  function countText(n) {
    const r = new Intl.PluralRules(locale).select(n);
    const k = r === 'one' || r === 'few' || r === 'many' ? r : 'other';
    return (root.dataset[`count${k[0].toUpperCase()}${k.slice(1)}`] ?? '{n}').replace('{n}', String(n));
  }
  function paint() {
    list.forEach((el, i) => (el.hidden = i >= limit));
    more.hidden = limit >= list.length;
  }
  function apply({ resetPage = true } = {}) {
    list = items
      .filter((el) => (state.cat ? (el.dataset.cats ?? '').split(' ').includes(state.cat) : el.dataset.own === '1' && !(hideShorts && el.dataset.short === '1')))
      .filter((el) => !state.ch || el.dataset.ch === state.ch)
      .sort(compare[state.sort]);
    for (const el of items) el.hidden = true;
    grid.append(...list);
    if (resetPage) limit = PAGE;
    paint();
    count.textContent = countText(list.length);
    empty.hidden = list.length > 0;
    for (const a of cats) (a.dataset.cat ?? '') === state.cat ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current');
    chSel.value = state.ch;
    sortSel.value = state.sort;
    document.documentElement.classList.remove('vf-pending');
  }
  function loadMore() {
    if (limit >= list.length) return;
    limit += PAGE;
    paint();
  }

  for (const a of cats) a.addEventListener('click', (e) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
    e.preventDefault();
    state.cat = a.dataset.cat ?? '';
    writeUrl();
    apply();
  });
  chSel.addEventListener('change', () => { state.ch = chSel.value; writeUrl(); apply(); });
  sortSel.addEventListener('change', () => { state.sort = sortSel.value; writeUrl(); apply(); });
  root.querySelector('[data-reset]')?.addEventListener('click', (e) => { e.preventDefault(); state = { cat: '', ch: '', sort: 'new' }; writeUrl(); apply(); });
  more.addEventListener('click', loadMore);
  new IntersectionObserver((es) => es.some((e) => e.isIntersecting) && loadMore(), { rootMargin: '600px 0px' }).observe(sentinel);
  addEventListener('popstate', () => { const before = JSON.stringify(state); readUrl(); if (JSON.stringify(state) !== before) apply(); });
  readUrl();
  apply();
}
