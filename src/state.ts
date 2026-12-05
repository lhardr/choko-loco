import { useEffect, useReducer, type Dispatch } from 'react';
import { COLORS, COMPONENTS, FLAVORS, FORMS, MAX_COMBO, MAX_PAINT, PATTERNS, PLACES, SHELLS, TRANSFERS } from './data';

export interface PaintLayer {
  key: number;
  pattern: string;
  color: string;
  place: string;
  /** Drawn once when the layer is applied, so the layer never re-randomises. */
  seed: number;
}

/** Everything the drawing needs; this is also what goes into the box. */
export interface Design {
  form: string;
  shell: string;
  transfer: string;
  /** The preset flavour; kept while a combo is active so removing the last component returns to it. */
  flavor: string;
  /** Kombiner selv: component ids in the order chosen (max 3). Non-empty replaces the preset flavour. */
  combo: string[];
  name: string;
  paint: PaintLayer[];
}

export interface BoxItem extends Design {
  key: number;
}

export interface State extends Design {
  /** The paint layer being built (not applied yet). */
  bPattern: string;
  bPlace: string;
  bColor: string;
  box: BoxItem[];
}

export type Action =
  | { type: 'set'; patch: Partial<Omit<State, 'box' | 'paint'>> }
  | { type: 'applyPaint'; layer: PaintLayer }
  | { type: 'removePaint'; key: number }
  | { type: 'clearPaint' }
  | { type: 'toggleCombo'; id: string }
  | { type: 'clearCombo' }
  | { type: 'pickFlavor'; id: string }
  | { type: 'surprise'; design: Omit<Design, 'name'> }
  | { type: 'addToBox'; key: number }
  | { type: 'clearBox' }
  | { type: 'load'; item: BoxItem };

export const BOX_KEY = 'choko-loco-box-v1';

const INITIAL: Omit<State, 'box'> = {
  form: 'halv1', shell: 'moerk', transfer: 'ingen', flavor: 'pina', combo: [], name: '',
  bPattern: 'strokes', bPlace: 'hele', bColor: 'blueopal',
  paint: [
    { key: 1, pattern: 'spatter', color: 'pwhite', place: 'hele', seed: 11 },
    { key: 2, pattern: 'strokes', color: 'blueopal', place: 'venstre', seed: 23 },
    { key: 3, pattern: 'strokes', color: 'navy', place: 'hoejre', seed: 37 },
  ],
};

// Keys only need to be unique within this page; a counter avoids Date.now() collisions on fast taps.
let lastKey = Date.now();
export const newKey = () => (lastKey = Math.max(lastKey + 1, Date.now()));

const pickRandom = <T,>(xs: T[]): T => xs[Math.floor(Math.random() * xs.length)];
const newSeed = () => Math.floor(Math.random() * 1e9);

export function makeLayer(pattern: string, color: string, place: string): PaintLayer {
  return { key: newKey(), pattern, color, place, seed: newSeed() };
}

/** 1-3 distinct random components (the drawing puts bases at the bottom). */
export function randomCombo(): string[] {
  const k = 1 + Math.floor(Math.random() * MAX_COMBO);
  const pool = COMPONENTS.map((c) => c.id);
  const out: string[] = [];
  while (out.length < k) out.push(pool.splice(Math.floor(Math.random() * pool.length), 1)[0]);
  return out;
}

/**
 * Overrask mig: random form, shell (never Ruby), 1-4 layers, transfer on magnet moulds, and either
 * (about 1 in 3) an own combination or a preset flavour with an empty combo.
 */
export function randomDesign(): Omit<Design, 'name'> {
  const f = pickRandom(FORMS);
  const k = 1 + Math.floor(Math.random() * 4);
  return {
    form: f.id,
    shell: pickRandom(SHELLS.filter((s) => !s.out)).id,
    paint: Array.from({ length: k }, () => makeLayer(pickRandom(PATTERNS).id, pickRandom(COLORS).id, pickRandom(PLACES).id)),
    transfer: f.magnet ? pickRandom(TRANSFERS).id : 'ingen',
    flavor: pickRandom(FLAVORS).id,
    combo: Math.random() < 1 / 3 ? randomCombo() : [],
  };
}

function reducer(s: State, a: Action): State {
  switch (a.type) {
    case 'set':
      return { ...s, ...a.patch };
    case 'applyPaint':
      return s.paint.length >= MAX_PAINT ? s : { ...s, paint: [...s.paint, a.layer] };
    case 'removePaint':
      return { ...s, paint: s.paint.filter((x) => x.key !== a.key) };
    case 'clearPaint':
      return { ...s, paint: [] };
    case 'toggleCombo':
      if (s.combo.includes(a.id)) return { ...s, combo: s.combo.filter((x) => x !== a.id) };
      return s.combo.length >= MAX_COMBO ? s : { ...s, combo: [...s.combo, a.id] };
    case 'clearCombo':
      return { ...s, combo: [] };
    case 'pickFlavor':
      return { ...s, flavor: a.id, combo: [] };
    case 'surprise':
      return { ...s, ...a.design };
    case 'addToBox':
      return { ...s, box: [...s.box, { key: a.key, form: s.form, shell: s.shell, paint: s.paint, transfer: s.transfer, flavor: s.flavor, combo: s.combo, name: s.name }] };
    case 'clearBox':
      return { ...s, box: [] };
    case 'load': {
      const { form, shell, paint, transfer, flavor, combo, name } = a.item;
      return { ...s, form, shell, paint, transfer, flavor, combo, name };
    }
  }
}

// ---- localStorage box (every access guarded: private mode / blocked storage may throw) ----

const isObj = (x: unknown): x is Record<string, unknown> => typeof x === 'object' && x !== null;
const str = (x: unknown, fallback: string) => (typeof x === 'string' ? x : fallback);
const num = (x: unknown, fallback: number) => (typeof x === 'number' && Number.isFinite(x) ? x : fallback);

function sanitizeCombo(x: unknown): string[] {
  if (!Array.isArray(x)) return [];
  const ids = x.filter((id): id is string => typeof id === 'string' && COMPONENTS.some((c) => c.id === id));
  return [...new Set(ids)].slice(0, MAX_COMBO);
}

function sanitizeItem(x: unknown): BoxItem | null {
  if (!isObj(x)) return null;
  const paint = Array.isArray(x.paint) ? x.paint.filter(isObj).slice(0, MAX_PAINT).map((l, i) => ({
    key: num(l.key, i + 1),
    pattern: str(l.pattern, 'spatter'),
    color: str(l.color, 'pwhite'),
    place: str(l.place, 'hele'),
    seed: num(l.seed, 1),
  })) : [];
  return {
    key: num(x.key, newKey()),
    form: str(x.form, INITIAL.form),
    shell: str(x.shell, INITIAL.shell),
    transfer: str(x.transfer, 'ingen'),
    flavor: str(x.flavor, INITIAL.flavor),
    // Boxes saved before Kombiner selv have no combo: they load as an empty combo.
    combo: sanitizeCombo(x.combo),
    name: str(x.name, ''),
    paint,
  };
}

export function loadBox(): BoxItem[] {
  try {
    const raw = window.localStorage.getItem(BOX_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.map(sanitizeItem).filter((b): b is BoxItem => b !== null);
  } catch {
    return [];
  }
}

function saveBox(box: BoxItem[]) {
  try {
    window.localStorage.setItem(BOX_KEY, JSON.stringify(box));
  } catch {
    // Storage unavailable or full: the box still works for this visit.
  }
}

export function useChoko() {
  const [state, dispatch] = useReducer(reducer, undefined, () => ({ ...INITIAL, box: loadBox() }));
  useEffect(() => { saveBox(state.box); }, [state.box]);
  return [state, dispatch] as const;
}

/** Påfør: add the layer being built, with its own seed drawn now. */
export function applyPaint(state: State, dispatch: Dispatch<Action>) {
  if (state.paint.length >= MAX_PAINT) return;
  dispatch({ type: 'applyPaint', layer: makeLayer(state.bPattern, state.bColor, state.bPlace) });
}
