// Hovering a thumbnail scrubs the printed timecode, like dragging along a tape.
import { shortTime } from '../lib/format.js';

const fine = matchMedia('(hover: hover) and (pointer: fine)');
let active = null, raf = 0, px = 0;

document.addEventListener('pointermove', (e) => {
  if (e.pointerType !== 'mouse' || !fine.matches) return;
  const frame = e.target?.closest?.('.vcard__frame') ?? null;
  if (frame !== active) { reset(active); active = frame; }
  if (!active) return;
  px = e.clientX;
  cancelAnimationFrame(raf);
  raf = requestAnimationFrame(update);
}, { passive: true });

function update() {
  const tc = active?.querySelector('[data-tc]');
  const dur = Number(active?.dataset.dur);
  if (!tc || !(dur > 0)) return;
  const r = active.getBoundingClientRect();
  const x = Math.min(Math.max((px - r.left) / r.width, 0), 1);
  tc.dataset.orig ??= tc.textContent;
  tc.textContent = shortTime(Math.min(Math.floor(dur * x), dur));
}
function reset(frame) {
  const tc = frame?.querySelector('[data-tc]');
  if (tc?.dataset.orig) tc.textContent = tc.dataset.orig;
}
document.addEventListener('pointerout', (e) => {
  if (!active) return;
  const to = e.relatedTarget;
  if (!(to && active.contains(to))) { reset(active); active = null; }
});
