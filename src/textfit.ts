// Fit hand-lettered SVG text into a maximum width. Measures with a canvas in the
// drawing's own font (Gochi Hand), so the result matches what the SVG renders.

const HAND = "'Gochi Hand', cursive";
/** Reference estimate (12.6 units per letter at 25 px) for when no canvas is available. */
const EST_PER_PX = 12.6 / 25;

let ctx: CanvasRenderingContext2D | null | undefined;

export function measureHand(text: string, size: number): number {
  if (ctx === undefined) {
    try { ctx = document.createElement('canvas').getContext('2d'); } catch { ctx = null; }
  }
  if (!ctx) return text.length * size * EST_PER_PX;
  ctx.font = `${size}px ${HAND}`;
  return ctx.measureText(text).width;
}

export interface Fit {
  size: number;
  /** rendered width in drawing units */
  width: number;
  /** set only when even the minimum size is too wide: squeeze to exactly this width */
  textLength?: number;
}

/**
 * Keep `size` when the text fits in `maxW`; otherwise shrink it (not below `minSize`),
 * and only if that is still too wide, squeeze it with textLength.
 */
export function fitText(text: string, size: number, maxW: number, minSize: number): Fit {
  const w = measureHand(text, size);
  if (w <= maxW) return { size, width: w };
  const s = Math.max(minSize, Math.floor((size * maxW / w) * 10) / 10);
  const w2 = w * s / size;
  if (w2 <= maxW) return { size: s, width: w2 };
  return { size: s, width: maxW, textLength: Math.floor(maxW) };
}
