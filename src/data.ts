// Data tables copied from reference/choko-loco-reference.dc.html (Component constructor).

export type ProfileKind = 'dome' | 'box' | 'facet' | 'cone';

export interface Profile {
  k: ProfileKind;
  W: number;
  H: number;
  r?: number;
  Wt?: number;
}

export interface Form {
  id: string;
  name: string;
  top: string;
  p: Profile;
  magnet?: boolean;
}

export interface Shell {
  id: string;
  name: string;
  hex: string;
  long: string;
  out?: boolean;
}

export interface Color {
  id: string;
  name: string;
  hex: string;
  g: 'roxy' | 'gem';
}

export interface Pattern {
  id: string;
  name: string;
}

export interface Place {
  id: string;
  name: string;
  box: [number, number, number, number];
}

export interface Transfer {
  id: string;
  name: string;
}

export interface FlavorLayer {
  n: string;
  c: string;
  crumb?: boolean;
  w?: number;
}

export interface Flavor {
  id: string;
  name: string;
  layers: FlavorLayer[];
}

const circ = (rx: number, ry: number) =>
  `M${-rx},0 A${rx},${ry} 0 1 0 ${rx},0 A${rx},${ry} 0 1 0 ${-rx},0Z`;

export const FORMS: Form[] = [
  { id: 'draabe', name: 'Dråbe', top: 'M0,-102 C24,-74 57,-38 57,8 C57,58 30,96 0,96 C-30,96 -57,58 -57,8 C-57,-38 -24,-74 0,-102Z', p: { k: 'dome', W: 64, H: 66 } },
  { id: 'bloed', name: 'Blød diamant', top: 'M-70,-70 H40 Q70,-70 70,-40 V70 H-40 Q-70,70 -70,40 Z', p: { k: 'box', W: 85, H: 60, r: 16 } },
  { id: 'hjerte', name: 'Hjerte', top: 'M0,72 C-60,30 -95,-5 -85,-40 C-75,-80 -20,-85 0,-48 C20,-85 75,-80 85,-40 C95,-5 60,30 0,72Z', p: { k: 'dome', W: 90, H: 68 } },
  { id: 'halv1', name: 'Halvkugle', top: circ(85, 85), p: { k: 'dome', W: 88, H: 85 } },
  { id: 'oval', name: 'Oval halvkugle', top: circ(62, 85), p: { k: 'dome', W: 66, H: 100 } },
  { id: 'magnet', name: 'Magnet firkant', top: 'M-72,-72 H72 V72 H-72Z', p: { k: 'box', W: 85, H: 52, r: 4 }, magnet: true },
  { id: 'magnetd', name: 'Magnet diamant', top: 'M0,-96 L70,0 L0,96 L-70,0Z', p: { k: 'box', W: 85, H: 52, r: 4 }, magnet: true },
  { id: 'diamant', name: 'Diamant', top: 'M-46,-80 L46,-80 L92,0 L46,80 L-46,80 L-92,0Z', p: { k: 'facet', W: 92, H: 85 } },
  { id: 'kegle', name: 'Kegle', top: circ(72, 72), p: { k: 'cone', W: 82, Wt: 48, H: 95 } },
  { id: 'kirsebaer', name: 'Kirsebær', top: circ(80, 80), p: { k: 'dome', W: 84, H: 80 } },
  { id: 'kvart', name: 'Kvart kugle', top: circ(92, 92), p: { k: 'dome', W: 100, H: 50 } },
];

export const SHELLS: Shell[] = [
  { id: 'hvid', name: 'Hvid', hex: '#F2E6CC', long: 'hvid' },
  { id: 'moerk', name: 'Mørk', hex: '#3E2418', long: 'mørk' },
  { id: 'gold', name: 'Gold', hex: '#C98B45', long: 'gold' },
  { id: 'ruby', name: 'Ruby', hex: '#B5545F', long: 'ruby', out: true },
];

export const COLORS: Color[] = [
  { id: 'burgundy', name: 'Burgundy Ruby', hex: '#7A1F35', g: 'roxy' },
  { id: 'blueopal', name: 'Blue Opal', hex: '#4F8FB8', g: 'roxy' },
  { id: 'bluespinel', name: 'Blue Spinel', hex: '#2B4C8C', g: 'roxy' },
  { id: 'bronze', name: 'Spiced Bronze', hex: '#8C5A2B', g: 'roxy' },
  { id: 'honeygold', name: 'Honey Gold', hex: '#D4A23A', g: 'roxy' },
  { id: 'calcite', name: 'Green Calcite', hex: '#6FA86A', g: 'roxy' },
  { id: 'jasper', name: 'Yellow Jasper', hex: '#E3B93C', g: 'roxy' },
  { id: 'sangria', name: 'Sangria Red', hex: '#B3263A', g: 'roxy' },
  { id: 'garnet', name: 'Purple Garnet', hex: '#5E2D5A', g: 'roxy' },
  { id: 'nightblue', name: 'Night Blue', hex: '#1D2A4F', g: 'roxy' },
  { id: 'gemgold', name: 'Honey Gold (gem)', hex: '#E0B04E', g: 'gem' },
  { id: 'rhodonite', name: 'Pink Rhodonite', hex: '#D77C93', g: 'gem' },
  { id: 'jade', name: 'Purple Jade', hex: '#8B6BA8', g: 'gem' },
  { id: 'navy', name: 'Navy Blue Diamond', hex: '#24356B', g: 'gem' },
  { id: 'copper', name: 'Antique Copper', hex: '#A8613A', g: 'gem' },
  { id: 'pgreen', name: 'Grøn pulver', hex: '#3E7D3E', g: 'gem' },
  { id: 'pblack', name: 'Sort pulver', hex: '#1B1B1B', g: 'gem' },
  { id: 'pwhite', name: 'Hvid pulver', hex: '#FAFAF5', g: 'gem' },
];

export const PATTERNS: Pattern[] = [
  { id: 'fuld', name: 'Fuld farve' },
  { id: 'spatter', name: 'Spatter' },
  { id: 'swirl', name: 'Swirl' },
  { id: 'strokes', name: 'Strokes' },
  { id: 'twist', name: 'Twist' },
  { id: 'dots', name: 'Dots' },
];

export const PLACES: Place[] = [
  { id: 'hele', name: 'Hele', box: [-95, 95, -95, 95] },
  { id: 'venstre', name: 'Venstre', box: [-95, -5, -95, 95] },
  { id: 'hoejre', name: 'Højre', box: [5, 95, -95, 95] },
  { id: 'top', name: 'Top', box: [-95, 95, -95, -5] },
  { id: 'bund', name: 'Bund', box: [-95, 95, 5, 95] },
];

export const TRANSFERS: Transfer[] = [
  { id: 'ingen', name: 'Ingen' },
  { id: 'mist', name: 'Mistelten' },
  { id: 'gave', name: 'Gavepapir' },
  { id: 'kugle', name: 'Julekugle' },
];

export const FLAVORS: Flavor[] = [
  { id: 'salt', name: 'Saltkaramel', layers: [{ n: 'Saltkaramel', c: '#C47A2C' }] },
  { id: 'blue', name: 'Blueberry cheesecake', layers: [{ n: 'Blåbærganache', c: '#5A3768' }, { n: 'Cheesecake-midte', c: '#F2E6C4' }, { n: 'Crumble', c: '#B8864E', crumb: true, w: 0.7 }] },
  { id: 'kirs', name: 'Kirsebær', layers: [{ n: 'Kirsebærganache', c: '#8C1D2E' }, { n: 'Marcipan', c: '#E9D7AA' }] },
  { id: 'yuzu', name: 'Yuzu saltkaramel', layers: [{ n: 'Yuzu-saltkaramel', c: '#DDA334' }] },
  { id: 'pear', name: 'Prickly pear nut crumble', layers: [{ n: 'Pæregelé', c: '#CFCB6E' }, { n: 'Nøddecrumble', c: '#94643A', crumb: true, w: 0.8 }] },
  { id: 'pina', name: 'Pina colada', layers: [{ n: 'Ananasgelé', c: '#F0C541' }, { n: 'Rom-kokos-ganache', c: '#F3ECDD' }] },
  { id: 'lakr', name: 'Lakridskaramel', layers: [{ n: 'Lakridskaramel', c: '#2B2320' }] },
  { id: 'rosm', name: 'Rosmarin med saltmarcipan', layers: [{ n: 'Rosmaringanache', c: '#8DA176' }, { n: 'Saltmarcipan', c: '#E4D0A3' }] },
  { id: 'hind', name: 'Hindbærganache', layers: [{ n: 'Hindbærganache', c: '#C0335A' }] },
];

/** A filling component for Kombiner selv; same layer semantics (colour, crumb, weight) as FLAVORS layers. */
export interface Component extends FlavorLayer {
  id: string;
}

export const COMPONENTS: Component[] = [
  { id: 'hindbaer', n: 'Hindbærganache', c: '#C0335A' },
  { id: 'blaabaer', n: 'Blåbærganache', c: '#5A3768' },
  { id: 'kirsebaer', n: 'Kirsebærganache', c: '#8C1D2E' },
  { id: 'rosmarin', n: 'Rosmarin og honning ganache', c: '#A9A66A' },
  { id: 'nougat', n: 'Nougatcrunch', c: '#9A6A3F', crumb: true, w: 0.8 },
  { id: 'lakrids', n: 'Lakridskaramel', c: '#2B2320' },
  { id: 'cheese', n: 'Cheese cake', c: '#F2E6C4' },
  { id: 'saltkaramel', n: 'Saltkaramel', c: '#C47A2C' },
  { id: 'paere', n: 'Pæregele', c: '#CFCB6E' },
  { id: 'ananas', n: 'Ananasgele', c: '#F0C541' },
  { id: 'kokosrom', n: 'Kokosrom', c: '#F3ECDD' },
  { id: 'saltmarcipan', n: 'Saltmarcipan bund', c: '#E4D0A3', w: 0.7 },
  { id: 'noeddecrumble', n: 'Nøddecrumble bund', c: '#94643A', crumb: true, w: 0.7 },
];

export const MAX_COMBO = 3;

/** A component whose name ends in " bund" is a base and always lies at the bottom. */
export const isBase = (c: Component) => c.n.endsWith(' bund');

/**
 * Combo layers top to bottom: in the order they were chosen, except bases, which go last
 * (keeping their own relative order). Unknown ids are skipped.
 */
export function comboLayers(ids: string[]): Component[] {
  const cs = ids.map((id) => COMPONENTS.find((c) => c.id === id)).filter((c): c is Component => !!c);
  return [...cs.filter((c) => !isBase(c)), ...cs.filter(isBase)];
}

// Swatches light enough to need dark ink for the selected-tick badge.
export const LIGHT_INK = ['pwhite', 'jasper', 'gemgold', 'honeygold', 'rhodonite', 'calcite', 'blueopal'];

export const MAX_PAINT = 8;

// Lookups with the same fallbacks as the reference.
export const formOf = (id: string) => FORMS.find((f) => f.id === id) || FORMS[0];
export const shellOf = (id: string) => SHELLS.find((s) => s.id === id) || SHELLS[1];
export const flavorOf = (id: string) => FLAVORS.find((f) => f.id === id) || FLAVORS[0];
export const transferOf = (id: string) => TRANSFERS.find((t) => t.id === id) || TRANSFERS[0];
export const colorOf = (id: string) => COLORS.find((c) => c.id === id) || COLORS[0];
export const patternOf = (id: string) => PATTERNS.find((m) => m.id === id) || PATTERNS[0];
export const placeOf = (id: string) => PLACES.find((m) => m.id === id) || PLACES[0];

export interface Filling {
  /** true when Kombiner selv replaces the preset flavour */
  custom: boolean;
  /** layers top to bottom */
  layers: FlavorLayer[];
  /** flavour name, or the chosen components joined with " & " */
  label: string;
}

/** What is inside the chocolate: the own combination when it has components, else the preset flavour. */
export function fillingOf(flavor: string, combo: readonly string[] | undefined): Filling {
  const cl = comboLayers([...(combo ?? [])]);
  if (cl.length) return { custom: true, layers: cl, label: cl.map((l) => l.n).join(' & ') };
  const f = flavorOf(flavor);
  return { custom: false, layers: f.layers, label: f.name };
}
