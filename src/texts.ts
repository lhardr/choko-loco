import { colorOf, fillingOf, formOf, MAX_PAINT, patternOf, placeOf, shellOf } from './data';
import type { Design, State } from './state';

/** id of the drawing's <svg>, for the later PNG export. */
export const DRAWING_ID = 'choko-drawing';

export function drawingTexts(d: Design) {
  const form = formOf(d.form), shell = shellOf(d.shell), filling = fillingOf(d.flavor, d.combo);
  const title = (d.name || filling.label).toUpperCase();
  const subtitle = `${form.name} i ${shell.long} chokolade` + (d.name ? ` · ${filling.label}` : '');
  const fill = filling.layers.map((l) => l.n).join(', ');
  const aria = `Skitse af ${title}: ${subtitle}, ${filling.custom ? 'egen kombination af fyld, oppefra' : 'fyld'} ${fill}`;
  return { title, subtitle, aria };
}


/** "Påfør …" text: what the next layer will be, or the 8-layer limit. */
export function applyLabel(state: State) {
  if (state.paint.length >= MAX_PAINT) return '(højst 8 lag)';
  return `${patternOf(state.bPattern).name.toLowerCase()} i ${colorOf(state.bColor).name} · ${placeOf(state.bPlace).name.toLowerCase()}`;
}
