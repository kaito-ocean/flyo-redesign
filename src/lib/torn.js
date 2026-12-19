// Deterministic torn-paper silhouettes as CSS clip-path polygons.
// Same seed -> same shape on every build, so layouts don't jump between deploys.
//
// Real tears aren't periodic: the edge wanders (random walk), mostly shallow, with the odd
// deep bite where the paper caught. Edges that aren't listed stay as clean cuts.
function rng(seed) {
  let s = typeof seed === 'number' ? seed : [...String(seed)].reduce((a, c) => (a * 31 + c.charCodeAt(0)) | 0, 7);
  return () => ((s = (s * 1664525 + 1013904223) | 0), ((s >>> 0) % 10000) / 10000);
}

function edge(r, n, depth) {
  const out = [];
  let v = r() * depth * 0.5;
  for (let i = 0; i <= n; i++) {
    v += (r() - 0.5) * depth * 0.55; // wander
    if (r() < 0.06) v += depth * (0.5 + r() * 0.6); // a bite where it caught
    v = Math.min(Math.max(v, 0), depth * 1.15);
    v = v * 0.86 + depth * 0.06; // drift back toward a shallow tear
    out.push(+v.toFixed(1));
  }
  return out;
}

/**
 * @param seed   any string/number
 * @param depth  max tear depth in px
 * @param edges  which edges tear: 't','r','b','l' (others stay straight)
 * @param steps  points per long edge (more = finer rips)
 */
export function torn(seed, { depth = 10, edges = 'trbl', steps = 26 } = {}) {
  const r = rng(seed);
  const n = Math.max(steps, 8);
  const m = Math.max(Math.round(n * 0.6), 6);
  const on = (e) => edges.includes(e);
  const T = on('t') ? edge(r, n, depth) : Array(n + 1).fill(0);
  const R = on('r') ? edge(r, m, depth * 0.8) : Array(m + 1).fill(0);
  const B = on('b') ? edge(r, n, depth) : Array(n + 1).fill(0);
  const L = on('l') ? edge(r, m, depth * 0.8) : Array(m + 1).fill(0);
  // uneven spacing too: a ruler-straight x step is a giveaway
  const xs = (k) => Array.from({ length: k + 1 }, (_, i) => (i === 0 || i === k ? (i / k) * 100 : ((i + (r() - 0.5) * 0.7) / k) * 100));
  const tx = xs(n), bx = xs(n), ry = xs(m), ly = xs(m);
  const pts = [];
  for (let i = 0; i <= n; i++) pts.push(`${tx[i].toFixed(2)}% ${T[i]}px`);
  for (let i = 1; i < m; i++) pts.push(`calc(100% - ${R[i]}px) ${ry[i].toFixed(2)}%`);
  for (let i = n; i >= 0; i--) pts.push(`${bx[i].toFixed(2)}% calc(100% - ${B[i]}px)`);
  for (let i = m - 1; i >= 1; i--) pts.push(`${L[i]}px ${ly[i].toFixed(2)}%`);
  return `polygon(${pts.join(', ')})`;
}

export const seeded = rng;

/** Stable pseudo-random number in [0,1) for a key (e.g. a video id). */
export const hash01 = (key) => rng(String(key))();
