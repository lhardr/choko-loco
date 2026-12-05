// "Gem billede": rasterise the drawing's <svg> to a 2x PNG.
// The SVG is drawn through an <img>, which cannot see the page's fonts or the HTML
// around the SVG, so the Gochi Hand font is inlined as a data URL and the notebook
// page and ribbon are added to the copy as rects.
import { DRAWING_ID } from './texts';

const VIEW_W = 1000, VIEW_H = 640, SCALE = 2;
const PAGE = '#FBF5E6', RIBBON = '#A8262C';
/** The only font the drawing uses (see Drawing.tsx). */
const FONTS = [{ family: 'Gochi Hand', file: 'gochi-hand-latin-400-normal.woff2' }];
const SVG_NS = 'http://www.w3.org/2000/svg';

let fontCss: Promise<string> | null = null;

function toBase64(buf: ArrayBuffer): string {
  const bytes = new Uint8Array(buf);
  let bin = '';
  for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(bin);
}

/** @font-face rules with the woff2 files as data URLs; fetched once per page load. */
function inlineFontCss(): Promise<string> {
  fontCss ??= Promise.all(FONTS.map(async ({ family, file }) => {
    const res = await fetch(`${import.meta.env.BASE_URL}fonts/${file}`);
    if (!res.ok) throw new Error(`font ${file}: ${res.status}`);
    const b64 = toBase64(await res.arrayBuffer());
    return `@font-face{font-family:'${family}';font-style:normal;font-weight:400;src:url(data:font/woff2;base64,${b64}) format('woff2');}`;
  })).then((rules) => rules.join(''))
    .catch((e) => { fontCss = null; throw e; });
  return fontCss;
}

function el(name: string, attrs: Record<string, string | number>): SVGElement {
  const e = document.createElementNS(SVG_NS, name);
  for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, String(v));
  return e;
}

async function svgMarkup(svg: SVGSVGElement): Promise<string> {
  const css = await inlineFontCss();
  const copy = svg.cloneNode(true) as SVGSVGElement;
  copy.setAttribute('xmlns', SVG_NS);
  copy.setAttribute('width', String(VIEW_W * SCALE));
  copy.setAttribute('height', String(VIEW_H * SCALE));
  copy.removeAttribute('class');
  const style = el('style', {});
  style.textContent = css;
  // Page and ribbon are HTML around the SVG on screen (index.css .notebook/.ribbon).
  const page = el('rect', { x: 0, y: 0, width: VIEW_W, height: VIEW_H, fill: PAGE });
  const ribbon = el('rect', { x: 34, y: 0, width: 14, height: VIEW_H, fill: RIBBON, opacity: 0.9 });
  const defs = copy.querySelector('defs');
  copy.insertBefore(style, copy.firstChild);
  copy.insertBefore(page, defs ? defs.nextSibling : style.nextSibling);
  copy.insertBefore(ribbon, page.nextSibling);
  return new XMLSerializer().serializeToString(copy);
}

const nextFrame = () => new Promise<void>((r) => requestAnimationFrame(() => r()));

async function loadImage(src: string): Promise<HTMLImageElement> {
  const img = new Image();
  img.decoding = 'sync';
  img.src = src;
  if (img.decode) await img.decode();
  else await new Promise<void>((ok, fail) => { img.onload = () => ok(); img.onerror = () => fail(new Error('image')); });
  return img;
}

/** The current drawing as a 2000x1280 PNG. */
export async function renderDrawingPng(): Promise<Blob> {
  const svg = document.getElementById(DRAWING_ID);
  if (!(svg instanceof SVGSVGElement)) throw new Error('no drawing');
  const markup = await svgMarkup(svg);
  const img = await loadImage(`data:image/svg+xml;charset=utf-8,${encodeURIComponent(markup)}`);
  const canvas = document.createElement('canvas');
  canvas.width = VIEW_W * SCALE;
  canvas.height = VIEW_H * SCALE;
  const g = canvas.getContext('2d');
  if (!g) throw new Error('no canvas');
  // Safari sometimes paints an SVG image's embedded fonts only from the second draw on.
  g.drawImage(img, 0, 0, canvas.width, canvas.height);
  await nextFrame();
  g.clearRect(0, 0, canvas.width, canvas.height);
  g.drawImage(img, 0, 0, canvas.width, canvas.height);
  return new Promise((ok, fail) => canvas.toBlob((b) => (b ? ok(b) : fail(new Error('toBlob'))), 'image/png'));
}

/** "Mormors ÆØÅ-guf" -> "mormors-aeoeaa-guf" */
export function slugify(s: string): string {
  const slug = s.toLowerCase()
    .replace(/æ/g, 'ae').replace(/ø/g, 'oe').replace(/å/g, 'aa')
    .normalize('NFKD').replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
  return slug || 'choko-loco';
}

export function downloadBlob(blob: Blob, fileName: string) {
  const href = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = href;
  a.download = fileName;
  a.rel = 'noopener';
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(href), 30_000);
}

/** Share sheet only on touch devices; desktops (also Safari on a Mac, which can share files) download. */
export function shareFile(file: File, title: string): Promise<void> | null {
  const touch = typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches;
  if (!touch || typeof navigator.share !== 'function' || !navigator.canShare?.({ files: [file] })) return null;
  return navigator.share({ files: [file], title });
}
