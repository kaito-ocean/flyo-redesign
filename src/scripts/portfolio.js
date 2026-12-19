// Portfolio filters: ported from the live site. Creator (?author) and role (?role) with URL sync.
const root = document.querySelector('[data-portfolio]');
const items = [...(root?.querySelectorAll('[data-item]') ?? [])];
if (root && items.length) {
  const roles = [...root.querySelectorAll('[data-role]')];
  const authorSel = root.querySelector('[data-author-select]');
  const empty = root.querySelector('[data-empty]');
  const validRoles = new Set(roles.map((b) => b.dataset.role ?? ''));
  const validAuthors = new Set([...(authorSel?.options ?? [])].map((o) => o.value));
  let state = { role: '', author: '' };
  const readUrl = () => {
    const p = new URL(location.href).searchParams;
    const role = p.get('role') ?? '', author = p.get('author') ?? '';
    state = { role: validRoles.has(role) ? role : '', author: validAuthors.has(author) ? author : '' };
  };
  const writeUrl = () => {
    const u = new URL(location.href);
    for (const k of ['role', 'author']) state[k] ? u.searchParams.set(k, state[k]) : u.searchParams.delete(k);
    if (u.href !== location.href) history.replaceState(history.state, '', u);
  };
  const apply = () => {
    let n = 0;
    for (const el of items) {
      const ok = (!state.role || (el.dataset.roles ?? '').split(' ').includes(state.role)) && (!state.author || el.dataset.author === state.author);
      el.hidden = !ok;
      if (ok) n++;
    }
    empty.hidden = n > 0;
    for (const b of roles) b.setAttribute('aria-pressed', String((b.dataset.role ?? '') === state.role));
    if (authorSel) authorSel.value = state.author;
  };
  for (const b of roles) b.addEventListener('click', () => { state.role = b.dataset.role ?? ''; writeUrl(); apply(); });
  authorSel?.addEventListener('change', () => { state.author = authorSel.value; writeUrl(); apply(); });
  root.querySelector('[data-reset]')?.addEventListener('click', () => { state = { role: '', author: '' }; writeUrl(); apply(); });
  addEventListener('popstate', () => { readUrl(); apply(); });
  readUrl();
  apply();
}
