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

/** Soft-edge filter for a paint layer; Drawing.tsx maps it to its own (prefixed) filter id. */
export type PaintFilter = 'none' | 'soften' | 'smear' | 'smudge';

export interface PaintShape {
  d: string;
  fill: string;
  stroke: string;
  sw: number;
  op: number;
  filter: PaintFilter;
}

type Pt = [number, number];

/**
 * One paint layer becomes one SVG path inside the 200x200 top view.
 * Organic look: wide tapered shapes, slightly transparent, with soft displaced edges (filters in <defs>).
 */
export function paintPath(layer: PaintSpec, hex: string): PaintShape {
  const r = rng(layer.seed);
  const place = PLACES.find((p) => p.id === layer.place) || PLACES[0];
  const [x0, x1, y0, y1] = place.box;
  const whole = place.id === 'hele';
  const rx = () => x0 + r() * (x1 - x0), ry = () => y0 + r() * (y1 - y0);
  const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2;
  const f = (n: number) => n.toFixed(1);
  const dot = (x: number, y: number, rad: number) => `M${f(x - rad)},${f(y)} a${f(rad)},${f(rad)} 0 1 0 ${f(2 * rad)},0 a${f(rad)},${f(rad)} 0 1 0 ${f(-2 * rad)},0`;
  // A filled band along a centre line, with a half-width per point.
  const ribbon = (pts: Pt[], ws: number[]) => {
    const L: Pt[] = [], R: Pt[] = [];
    for (let i = 0; i < pts.length; i++) {
      const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)];
      let dx = b[0] - a[0], dy = b[1] - a[1];
      const len = Math.hypot(dx, dy) || 1; dx /= len; dy /= len;
      L.push([pts[i][0] - dy * ws[i], pts[i][1] + dx * ws[i]]);
      R.push([pts[i][0] + dy * ws[i], pts[i][1] - dx * ws[i]]);
    }
    const all = L.concat(R.reverse());
    return 'M' + all.map((q) => `${f(q[0])},${f(q[1])}`).join(' L') + 'Z ';
  };
  const out = (d: string, op: number, filter: PaintFilter): PaintShape => ({ d, fill: hex, stroke: 'none', sw: 0, op, filter });

  if (layer.pattern === 'fuld') {
    // Full coat: covers the whole mould, or one half with a soft dividing edge. The shape clip trims it.
    const bx = place.box.map((v) => (Math.abs(v) >= 90 ? Math.sign(v) * 125 : 0));
    const d = `M${bx[0]},${bx[2]} H${bx[1]} V${bx[3]} H${bx[0]}Z`;
    return out(d, 0.95, whole ? 'none' : 'smear');
  }
  if (layer.pattern === 'spatter') {
    let d = '';
    const n = whole ? 60 : 36;
    for (let i = 0; i < n; i++) d += dot(rx(), ry(), 0.8 + Math.pow(r(), 3.2) * 6.5);
    return out(d, 0.9, 'soften');
  }
  if (layer.pattern === 'dots') {
    let d = '';
    for (let x = x0 + 16; x < x1; x += 34) for (let y = y0 + 16; y < y1; y += 34) {
      if (r() < 0.12) continue;
      d += dot(x + (r() - 0.5) * 10, y + (r() - 0.5) * 10, 6 + r() * 3.5);
    }
    return out(d, 0.88, 'soften');
  }
  if (layer.pattern === 'strokes') {
    let d = '';
    const n = whole ? 4 : 3;
    for (let i = 0; i < n; i++) {
      const a = (-40 + (r() - 0.5) * 34) * Math.PI / 180, Lg = 95 + r() * 75, w = 12 + r() * 12;
      const c = [rx(), ry()], u = [Math.cos(a), Math.sin(a)], bend = (r() - 0.5) * 18;
      const pts: Pt[] = [], ws: number[] = [];
      for (let k = 0; k <= 20; k++) {
        const s = k / 20, along = (s - 0.5) * Lg, side = Math.sin(s * Math.PI) * bend;
        pts.push([c[0] + u[0] * along - u[1] * side, c[1] + u[1] * along + u[0] * side]);
        ws.push(w * Math.pow(Math.sin(Math.PI * Math.min(1, s * 1.15)), 0.7) * (0.85 + r() * 0.3) + 0.5);
      }
      d += ribbon(pts, ws);
    }
    return out(d, 0.8, 'smear');
  }
  if (layer.pattern === 'swirl') {
    const sc = whole ? 1 : 0.62;
    const sx = cx + (r() - 0.5) * 18 * sc, sy = cy + (r() - 0.5) * 18 * sc, a0 = r() * Math.PI * 2;
    const tmax = 3.7 * Math.PI, pts: Pt[] = [], ws: number[] = [];
    for (let th = 0.3; th <= tmax; th += 0.12) {
      const rad = (5 + 7.4 * th) * sc, u = th / tmax;
      pts.push([sx + Math.cos(th + a0) * rad, sy + Math.sin(th + a0) * rad]);
      ws.push((3 + 13 * Math.pow(u, 0.6)) * sc * (0.9 + 0.2 * Math.sin(th * 2.3)));
    }
    return out(ribbon(pts, ws), 0.8, 'smear');
  }
  // twist: a finger pressed into the paint and turned, a wide dab trailing into a thin curved smear
  let d = '';
  const n = whole ? 3 : 2;
  for (let i = 0; i < n; i++) {
    const tx = x0 + 28 + r() * Math.max(1, x1 - x0 - 56), ty = y0 + 28 + r() * Math.max(1, y1 - y0 - 56);
    const R = 18 + r() * 12, a0 = r() * Math.PI * 2, sweep = (2.6 + r() * 1.2) * (r() < 0.5 ? 1 : -1);
    const pts: Pt[] = [], ws: number[] = [];
    for (let k = 0; k <= 26; k++) {
      const s = k / 26, a = a0 + sweep * s, rad = R * (1 - 0.25 * s);
      pts.push([tx + Math.cos(a) * rad, ty + Math.sin(a) * rad]);
      ws.push(16 * Math.pow(1 - s, 0.85) + 1.5);
    }
    d += ribbon(pts, ws) + dot(pts[0][0], pts[0][1], 15);
  }
  return out(d, 0.76, 'smudge');
}

export interface LayerSlot {
  /** band top and height in cross-section units */
  y: number;
  h: number;
  c: string;
  crumb: boolean;
  label: string;
  /** label anchor y in drawing units (the baseline of a one-line label) */
  ly: number;
  /** the label as drawn: one line, or two when one line would fall below LABEL_MIN */
  lines: LabelLine[];
  arrow: string;
}

export interface LabelLine {
  text: string;
  /** baseline y in drawing units */
  y: number;
  /** font size and optional squeeze (see textfit.ts) */
  size: number;
  textLength?: number;
  width: number;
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

/** Room for a label line with baseline y: from LABEL_X to just left of the shell outline. */
function labelRoom(p: Profile, y: number): number {
  // Glyphs reach ~0.8 em above and ~0.25 em below the baseline.
  return shellLeftX(p, y - 20, y + 7) - LABEL_GAP - LABEL_X;
}

/**
 * Fit a label at baseline ly. One line when it fits at LABEL_MIN or larger; otherwise it is
 * wrapped onto two lines (centred on ly) at the word break that keeps the larger size, rather
 * than squeezing one line below the minimum.
 */
export function fitLabel(p: Profile, label: string, ly: number, fit: Fitter): LabelLine[] {
  const one = fit(label, LABEL_SIZE, labelRoom(p, ly), LABEL_MIN);
  const words = label.split(' ');
  if (!one.textLength || words.length < 2) return [{ text: label, y: ly, ...one }];
  let best: LabelLine[] | null = null, bestScore = -Infinity;
  for (let i = 1; i < words.length; i++) {
    const a = words.slice(0, i).join(' '), b = words.slice(i).join(' ');
    // Line height ~1 em; the pair is centred on the one-line baseline.
    const ya = ly - 12, yb = ly + 13;
    const fa = fit(a, LABEL_SIZE, labelRoom(p, ya), LABEL_MIN), fb = fit(b, LABEL_SIZE, labelRoom(p, yb), LABEL_MIN);
    // Both lines share one size (the smaller), so the label reads as one piece of lettering.
    const size = Math.min(fa.size, fb.size);
    const squeezed = (fa.textLength ? 1 : 0) + (fb.textLength ? 1 : 0);
    const score = size - squeezed * 100;
    if (score > bestScore) {
      bestScore = score;
      const line = (text: string, y: number, f: { size: number; width: number; textLength?: number }): LabelLine =>
        ({ text, y, size, width: f.textLength ? f.width : f.width * size / f.size, textLength: f.textLength });
      best = [line(a, ya, fa), line(b, yb, fb)];
    }
  }
  return best ?? [{ text: label, y: ly, ...one }];
}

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
    const lines = fitLabel(p, label, ly, fit);
    const endX = LABEL_X + Math.max(...lines.map((x) => x.width)) + 12;
    const sx = CX - p.W * S * 0.32, sy = BY + (yy + h / 2) * S;
    return { y: yy, h, c: l.c, crumb: !!l.crumb, label, ly, lines, arrow: `M${endX.toFixed(1)},${ly - 8} Q${sx - 18},${ly - 10} ${sx},${sy}` };
  });
}

/** Arrow from the shell label to the shell wall. */
export function shellArrow(p: Profile): string {
  return `M${CX - 60},${BY + 66} Q${CX - p.W * S * 0.72},${BY + 62} ${CX - p.W * S * 0.66},${BY + 4}`;
}
