// Deterministic torn-paper silhouettes as CSS clip-path polygons.
// Same seed -> same shape on every build, so layouts don't jump between deploys.
function rng(seed) {
  let s = typeof seed === 'number' ? seed : [...String(seed)].reduce((a, c) => (a * 31 + c.charCodeAt(0)) | 0, 7);
  return () => ((s = (s * 1664525 + 1013904223) | 0), ((s >>> 0) % 10000) / 10000);
}

/**
 * @param seed   any string/number
 * @param depth  max tear depth in px
 * @param edges  which edges tear: 't','r','b','l' (others stay straight)
 * @param steps  points per edge (more = finer rips)
 */
export function torn(seed, { depth = 10, edges = 'trbl', steps = 26 } = {}) {
  const r = rng(seed);
  const pts = [];
  const j = (on) => (on ? +(r() * depth).toFixed(1) : 0);
  // a tear has big bites + fine fibre jitter
  const bite = (on, i) => (on ? +((Math.sin(i * 0.9 + r() * 6) * 0.5 + 0.5) * depth * 0.6 + r() * depth * 0.5).toFixed(1) : 0);
  const T = edges.includes('t'), R = edges.includes('r'), B = edges.includes('b'), L = edges.includes('l');
  for (let i = 0; i <= steps; i++) pts.push(`${((i / steps) * 100).toFixed(2)}% ${bite(T, i)}px`);
  for (let i = 1; i <= steps * 0.6; i++) pts.push(`calc(100% - ${j(R)}px) ${((i / (steps * 0.6)) * 100).toFixed(2)}%`);
  for (let i = steps; i >= 0; i--) pts.push(`${((i / steps) * 100).toFixed(2)}% calc(100% - ${bite(B, i)}px)`);
  for (let i = Math.floor(steps * 0.6) - 1; i >= 1; i--) pts.push(`${j(L)}px ${((i / (steps * 0.6)) * 100).toFixed(2)}%`);
  return `polygon(${pts.join(', ')})`;
}

export const seeded = rng;
