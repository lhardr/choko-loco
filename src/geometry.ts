// Pure geometry ported 1:1 from the reference prototype: prof(), rng(), paintPath()
// and the filling-layer band maths from renderVals().
import { PLACES, type FlavorLayer, type Profile } from './data';

/** Shell wall thickness, cross-section scale and origin (reference renderVals). */
export const T = 11;
export const S = 1.55;
export const CX = 400;
export const BY = 470;

/** Cross-section outline for a form profile, inset by t (0 = outer, T = inner). */
export function prof(p: Profile, t: number): string {
  const y0 = -t, top = -(p.H - t);
  if (p.k === 'dome') { const W = p.W - t, ry = p.H - 2 * t; return `M${-W},${y0} A${W},${ry} 0 0 1 ${W},${y0} Z`; }
  if (p.k === 'box') { const W = p.W - t, r = Math.max((p.r ?? 0) - t / 2, 2); return `M${-W},${y0} V${top + r} Q${-W},${top} ${-W + r},${top} H${W - r} Q${W},${top} ${W},${top + r} V${y0} Z`; }
  if (p.k === 'facet') { const W = p.W - t, mid = y0 + (top - y0) * 0.45; return `M${-W},${y0} V${mid} L${-W * 0.6},${top} H${W * 0.6} L${W},${mid} V${y0} Z`; }
  const Wb = p.W - t, Wt = (p.Wt ?? 0) - t * 0.6; return `M${-Wb},${y0} L${-Wt},${top} H${Wt} L${Wb},${y0} Z`;
}

/** Seeded PRNG (mulberry32), identical to the reference. */
export function rng(seed: number): () => number {
  let a = seed >>> 0;
  return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

export interface PaintSpec {
  pattern: string;
  place: string;
  seed: number;
}

export interface PaintShape {
  d: string;
  fill: string;
  stroke: string;
  sw: number;
  op: number;
}

/** One paint layer becomes one SVG path (fill or stroke) inside the 200x200 top view. */
export function paintPath(layer: PaintSpec, hex: string): PaintShape {
  const r = rng(layer.seed);
  const place = PLACES.find((p) => p.id === layer.place) || PLACES[0];
  const [x0, x1, y0, y1] = place.box;
  const whole = place.id === 'hele';
  const rx = () => x0 + r() * (x1 - x0), ry = () => y0 + r() * (y1 - y0);
  const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2;
  const f = (n: number) => n.toFixed(1);
  const dot = (x: number, y: number, rad: number) => `M${f(x - rad)},${f(y)} a${f(rad)},${f(rad)} 0 1 0 ${f(2 * rad)},0 a${f(rad)},${f(rad)} 0 1 0 ${f(-2 * rad)},0`;
  const filled = (d: string): PaintShape => ({ d, fill: hex, stroke: 'none', sw: 0, op: 0.96 });
  const stroked = (d: string, sw: number): PaintShape => ({ d, fill: 'none', stroke: hex, sw, op: 0.96 });
  if (layer.pattern === 'spatter') {
    let d = '';
    const n = whole ? 55 : 32;
    for (let i = 0; i < n; i++) d += dot(rx(), ry(), 0.9 + Math.pow(r(), 3) * 6);
    return filled(d);
  }
  if (layer.pattern === 'dots') {
    let d = '';
    for (let x = x0 + 16; x < x1; x += 34) for (let y = y0 + 16; y < y1; y += 34) {
      if (r() < 0.12) continue;
      d += dot(x + (r() - 0.5) * 10, y + (r() - 0.5) * 10, 6 + r() * 3);
    }
    return filled(d);
  }
  if (layer.pattern === 'strokes') {
    let d = '';
    const n = whole ? 5 : 3;
    for (let i = 0; i < n; i++) {
      const a = (-40 + (r() - 0.5) * 30) * Math.PI / 180, L = 80 + r() * 80, w = 7 + r() * 10;
      const c = [rx(), ry()], u = [Math.cos(a), Math.sin(a)], nn = [-u[1], u[0]];
      const A = [c[0] - u[0] * L / 2, c[1] - u[1] * L / 2], B = [c[0] + u[0] * L / 2, c[1] + u[1] * L / 2];
      d += `M${f(A[0])},${f(A[1])} Q${f(c[0] + nn[0] * w)},${f(c[1] + nn[1] * w)} ${f(B[0])},${f(B[1])} Q${f(c[0] - nn[0] * w * 0.5)},${f(c[1] - nn[1] * w * 0.5)} ${f(A[0])},${f(A[1])}Z `;
    }
    return filled(d);
  }
  if (layer.pattern === 'swirl') {
    const sx = cx + (r() - 0.5) * 16, sy = cy + (r() - 0.5) * 16;
    const scale = whole ? 1 : 0.55, a0 = r() * Math.PI * 2;
    let d = '';
    for (let th = 0; th <= 5 * Math.PI; th += 0.22) {
      const rad = (3 + 5.2 * th) * scale;
      d += (d ? ' L' : 'M') + `${f(sx + Math.cos(th + a0) * rad)},${f(sy + Math.sin(th + a0) * rad)}`;
    }
    return stroked(d, 5);
  }
  // twist: a finger dabbed and turned, a thick round-ended crescent
  let d = '';
  const n = whole ? 3 : 1;
  for (let i = 0; i < n; i++) {
    const tx = n === 1 ? cx + (r() - 0.5) * 14 : x0 + 30 + r() * (x1 - x0 - 60);
    const ty = n === 1 ? cy + (r() - 0.5) * 14 : y0 + 30 + r() * (y1 - y0 - 60);
    const R = 20 + r() * 8, a0 = r() * Math.PI * 2, a1 = a0 + Math.PI * 1.45;
    d += `M${f(tx + Math.cos(a0) * R)},${f(ty + Math.sin(a0) * R)} A${f(R)},${f(R)} 0 1 1 ${f(tx + Math.cos(a1) * R)},${f(ty + Math.sin(a1) * R)} `;
  }
  return stroked(d, 15);
}

export interface LayerSlot {
  /** band top and height in cross-section units */
  y: number;
  h: number;
  c: string;
  crumb: boolean;
  label: string;
  /** label baseline y in drawing units */
  ly: number;
  /** label font size and optional squeeze (see textfit.ts) */
  size: number;
  textLength?: number;
  arrow: string;
}

/** Left labels start here; their arrows start this far after the text. */
export const LABEL_X = 58;
export const LABEL_SIZE = 25;
export const LABEL_MIN = 16;
/** Gap kept between a label and the shell outline (covers the wobble filter's displacement too). */
const LABEL_GAP = 16;

/** Half the outer width of the cross-section at local height y (0 = base, -H = top). */
function halfWidth(p: Profile, y: number): number {
  const u = Math.min(1, Math.max(0, -y / p.H));
  if (p.k === 'dome') return p.W * Math.sqrt(Math.max(0, 1 - u * u));
  if (p.k === 'box') return p.W;
  if (p.k === 'facet') return u <= 0.45 ? p.W : p.W - 0.4 * p.W * (u - 0.45) / 0.55;
  return p.W + ((p.Wt ?? 0) - p.W) * u;
}

/**
 * Leftmost x (drawing units) of the shell outline between drawing heights ya and yb.
 * When the band is above the shell, the labels may run up to a bit left of the centre line.
 */
export function shellLeftX(p: Profile, ya: number, yb: number): number {
  const lo = Math.max((ya - BY) / S, -p.H), hi = Math.min((yb - BY) / S, 0);
  if (lo > hi) return CX - 40;
  let w = 0;
  for (let i = 0; i <= 8; i++) w = Math.max(w, halfWidth(p, lo + (hi - lo) * i / 8));
  return CX - w * S;
}

type Fitter = (text: string, size: number, maxW: number, minSize: number) => { size: number; width: number; textLength?: number };

/** Filling bands (top to bottom) plus their label position and arrow (reference slot()). */
export function layerSlots(p: Profile, layers: FlavorLayer[], fit: Fitter): LayerSlot[] {
  const n = layers.length;
  const wsum = layers.reduce((a, l) => a + (l.w || 1), 0);
  const Hi = p.H - 2 * T;
  let y = -(p.H - T);
  return layers.slice(0, 4).map((l, i) => {
    const h = Hi * (l.w || 1) / wsum, yy = y; y += h;
    const ly = n === 1 ? 330 : 230 + i * (220 / (n - 1));
    const label = l.n.toUpperCase();
    // Glyphs reach ~0.8 em above and ~0.25 em below the baseline.
    const maxW = shellLeftX(p, ly - 20, ly + 7) - LABEL_GAP - LABEL_X;
    const f = fit(label, LABEL_SIZE, maxW, LABEL_MIN);
    const endX = LABEL_X + f.width + 12;
    const sx = CX - p.W * S * 0.32, sy = BY + (yy + h / 2) * S;
    return { y: yy, h, c: l.c, crumb: !!l.crumb, label, ly, size: f.size, textLength: f.textLength, arrow: `M${endX.toFixed(1)},${ly - 8} Q${sx - 18},${ly - 10} ${sx},${sy}` };
  });
}

/** Arrow from the shell label to the shell wall. */
export function shellArrow(p: Profile): string {
  return `M${CX - 60},${BY + 66} Q${CX - p.W * S * 0.72},${BY + 62} ${CX - p.W * S * 0.66},${BY + 4}`;
}
