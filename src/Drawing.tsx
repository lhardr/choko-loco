import { memo, useEffect, useMemo, useState, type Ref } from 'react';
import { colorOf, fillingOf, formOf, MAX_PAINT, patternOf, shellOf, transferOf } from './data';
import { DRAWING_ID, drawingTexts } from './texts';
import { LABEL_X, layerSlots, paintPath, prof, shellArrow, T, type PaintFilter } from './geometry';
import { fitText } from './textfit';
import type { Design } from './state';

const INK = '#2A1F1A';
const HAND = "'Gochi Hand', cursive";
// Defs ids are document-global: the drawing is rendered once per page.
const ID = {
  wob: 'choko-wob',
  soft: 'choko-soft',
  soften: 'choko-soften',
  smear: 'choko-smear',
  smudge: 'choko-smudge',
  ah: 'choko-ah',
  innerCut: 'choko-inner-cut',
  topCut: 'choko-top-cut',
  crumb: 'choko-pat-crumb',
  pat: (id: string) => `choko-pat-${id}`,
};
const url = (id: string) => `url(#${id})`;
const paintFilter = (k: PaintFilter) => (k === 'none' ? undefined : url(ID[k]));

/** Lettering widths are measured in Gochi Hand, so measure again once the font has loaded. */
function useHandFontReady(): boolean {
  const probe = "25px 'Gochi Hand'";
  const [ready, setReady] = useState(() => {
    try { return document.fonts.check(probe); } catch { return false; }
  });
  useEffect(() => {
    if (ready) return;
    let alive = true;
    try {
      document.fonts.load(probe, 'ABCÆØÅ').then(() => { if (alive) setReady(true); }, () => {});
    } catch { /* no FontFaceSet: keep the estimate */ }
    return () => { alive = false; };
  }, [ready]);
  return ready;
}

/** Text that is squeezed to an exact width when it is still too long at its minimum size. */
const squeeze = (textLength?: number) => (textLength ? { textLength, lengthAdjust: 'spacingAndGlyphs' as const } : {});


/** One paint layer; its path is only rebuilt when its own pattern, place, seed or colour changes. */
const PaintLayerPath = memo(function PaintLayerPath({ pattern, place, seed, hex }: { pattern: string; place: string; seed: number; hex: string }) {
  const q = useMemo(() => paintPath({ pattern, place, seed }, hex), [pattern, place, seed, hex]);
  return (
    <path d={q.d} fill={q.fill} stroke={q.stroke} strokeWidth={q.sw} strokeLinecap="round" strokeLinejoin="round" opacity={q.op} filter={paintFilter(q.filter)} />
  );
});

interface Props {
  design: Design;
  ref?: Ref<SVGSVGElement>;
}

/**
 * The 1000x640 notebook drawing, ported from the reference. Difference for Safari performance:
 * the wobble filter only wraps line art (outlines, inner line, arrows, Kegle ridges, Kirsebær emboss);
 * filled areas (shell, filling bands) are drawn unfiltered under the wobbly ink. Top-view paint layers
 * carry their own soft-edge filter (soften/smear/smudge) and are memoised per layer.
 */
export const Drawing = memo(function Drawing({ design, ref }: Props) {
  const form = formOf(design.form), shell = shellOf(design.shell), transfer = transferOf(design.transfer);
  const p = form.p;
  const { title, subtitle, aria } = drawingTexts(design);
  const outerPath = useMemo(() => prof(p, 0), [p]);
  const innerPath = useMemo(() => prof(p, T), [p]);
  const fontReady = useHandFontReady();
  // fontReady is a dependency on purpose: it re-measures the lettering in the real font.
  const fillKey = `${design.flavor}|${design.combo.join(',')}`;
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const layers = useMemo(() => fillingOf(design.flavor, design.combo).layers, [fillKey]);
  const slots = useMemo(() => layerSlots(p, layers, fitText), [p, layers, fontReady]); // eslint-disable-line react-hooks/exhaustive-deps
  // Title and subtitle are centred on x=530; keep them inside the page (100..960).
  const titleFit = useMemo(() => fitText(title, 44, 860, 26), [title, fontReady]); // eslint-disable-line react-hooks/exhaustive-deps
  const subFit = useMemo(() => fitText(subtitle, 23, 860, 16), [subtitle, fontReady]); // eslint-disable-line react-hooks/exhaustive-deps

  const paint = design.paint.slice(0, MAX_PAINT);
  const usedPatterns = [...new Set(paint.map((l) => patternOf(l.pattern).name.toUpperCase()))];
  const transferOn = transfer.id !== 'ingen' && !!form.magnet;
  const colorLine1 = paint.length ? `${paint.length} LAG I FORMEN` : 'INGEN MØNSTRE';
  const colorLine2 = usedPatterns.join(' + ');
  // Centred on x=780 between the cross-section and the page edge.
  const line2Fit = useMemo(() => fitText(colorLine2, 22, 380, 15), [colorLine2, fontReady]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <svg ref={ref} id={DRAWING_ID} viewBox="0 0 1000 640" role="img" aria-label={aria} xmlns="http://www.w3.org/2000/svg" className="drawing-svg">
      <defs>
        <filter id={ID.wob} x="-10%" y="-10%" width="120%" height="120%">
          <feTurbulence type="fractalNoise" baseFrequency="0.025" numOctaves={2} seed={7} />
          <feDisplacementMap in="SourceGraphic" scale={5} />
        </filter>
        <filter id={ID.soft} x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation={6} /></filter>
        {/* Soft, displaced edges for the cocoa-butter paint layers (reference soften/smear/smudge). */}
        <filter id={ID.soften} x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation={0.8} /></filter>
        <filter id={ID.smear} x="-25%" y="-25%" width="150%" height="150%">
          <feTurbulence type="fractalNoise" baseFrequency="0.05" numOctaves={2} seed={4} result="n" />
          <feDisplacementMap in="SourceGraphic" in2="n" scale={9} result="d" />
          <feGaussianBlur in="d" stdDeviation={2.2} />
        </filter>
        <filter id={ID.smudge} x="-35%" y="-35%" width="170%" height="170%">
          <feTurbulence type="fractalNoise" baseFrequency="0.035" numOctaves={2} seed={9} result="n" />
          <feDisplacementMap in="SourceGraphic" in2="n" scale={14} result="d" />
          <feGaussianBlur in="d" stdDeviation={3.6} />
        </filter>
        <marker id={ID.ah} viewBox="0 0 10 10" refX={8} refY={5} markerWidth={9} markerHeight={9} orient="auto-start-reverse">
          <path d="M1,1 L9,5 L1,9" fill="none" stroke={INK} strokeWidth={1.6} strokeLinecap="round" strokeLinejoin="round" />
        </marker>
        <pattern id={ID.pat('mist')} width={46} height={46} patternUnits="userSpaceOnUse" patternTransform="rotate(15)">
          <ellipse cx={14} cy={14} rx={11} ry={5} fill="#6E8B3D" transform="rotate(-35 14 14)" />
          <ellipse cx={25} cy={18} rx={11} ry={5} fill="#86A04B" transform="rotate(30 25 18)" />
          <circle cx={20} cy={22} r={3.4} fill="#A3262E" /><circle cx={24} cy={25} r={3} fill="#A3262E" />
          <ellipse cx={38} cy={38} rx={10} ry={4.5} fill="#6E8B3D" transform="rotate(20 38 38)" />
          <circle cx={8} cy={38} r={3} fill="#A3262E" />
        </pattern>
        <pattern id={ID.pat('gave')} width={28} height={24} patternUnits="userSpaceOnUse">
          <path d="M0,0 L14,0 L7,12Z" fill="#B23A3F" /><path d="M14,0 L28,0 L21,12Z" fill="#8FA878" />
          <path d="M7,12 L21,12 L14,24Z" fill="#B23A3F" /><path d="M0,12 L7,12 L0,24Z M28,12 L21,12 L28,24Z" fill="#8FA878" />
        </pattern>
        <pattern id={ID.pat('kugle')} width={40} height={40} patternUnits="userSpaceOnUse">
          <circle cx={12} cy={14} r={8} fill="#B9622A" /><rect x={9} y={4} width={6} height={3} fill="#D9A441" />
          <path d="M5,14 H19" stroke="#E8B04A" strokeWidth={1.5} />
          <path d="M30,28 l0,-7 M30,28 l0,7 M30,28 l-6,-3.5 M30,28 l6,3.5 M30,28 l-6,3.5 M30,28 l6,-3.5" stroke="#E0A23A" strokeWidth={1.6} strokeLinecap="round" />
        </pattern>
        <pattern id={ID.crumb} width={14} height={12} patternUnits="userSpaceOnUse">
          <circle cx={3} cy={3} r={1.8} fill="#5C3A1E" /><circle cx={10} cy={7} r={2.2} fill="#E3C79A" /><circle cx={5} cy={10} r={1.4} fill="#5C3A1E" />
        </pattern>
        <clipPath id={ID.innerCut}><path d={innerPath} /></clipPath>
        <clipPath id={ID.topCut}><path d={form.top} /></clipPath>
      </defs>

      <text x={530} y={78} textAnchor="middle" fontFamily={HAND} fontSize={titleFit.size} fill={INK} {...squeeze(titleFit.textLength)}>{title}</text>
      <text x={530} y={114} textAnchor="middle" fontFamily={HAND} fontSize={subFit.size} fill="#7A5A44" {...squeeze(subFit.textLength)}>{subtitle}</text>

      {/* Cross-section */}
      <g transform="translate(400 470) scale(1.55)">
        <ellipse cx={0} cy={4} rx={p.W + 8} ry={7} fill="#5A3A20" opacity={0.14} filter={url(ID.soft)} />
        <path d={outerPath} fill={shell.hex} />
        <g clipPath={url(ID.innerCut)}>
          {slots.map((l, i) => (
            <g key={i}>
              <rect x={-110} y={l.y} width={220} height={l.h} fill={l.c} />
              {l.crumb && <rect x={-110} y={l.y} width={220} height={l.h} fill={url(ID.crumb)} opacity={0.9} />}
            </g>
          ))}
        </g>
        <g filter={url(ID.wob)}>
          <path d={outerPath} fill="none" stroke={INK} strokeWidth={1.6} strokeLinejoin="round" />
          <path d={innerPath} fill="none" stroke={INK} strokeWidth={0.9} opacity={0.7} />
        </g>
      </g>

      <g fontFamily={HAND} fontSize={25} fill={INK}>
        {slots.map((l, i) => (
          l.lines.map((t, j) => (
            <text key={`${i}-${j}`} x={LABEL_X} y={t.y} fontSize={t.size === 25 ? undefined : t.size} {...squeeze(t.textLength)}>{t.text}</text>
          ))
        ))}
        <text x={400} y={560} textAnchor="middle">{`SKAL: ${shell.long.toUpperCase()} CHOKOLADE`}</text>
      </g>
      {/* Arrows: two small filter regions (left and right) instead of one spanning the page. */}
      <g fill="none" stroke={INK} strokeWidth={2} strokeLinecap="round" markerEnd={url(ID.ah)} filter={url(ID.wob)}>
        {slots.map((l, i) => <path key={i} d={l.arrow} />)}
        <path d={shellArrow(p)} />
      </g>
      {(paint.length > 0 || transferOn) && (
        <g fill="none" stroke={INK} strokeWidth={2} strokeLinecap="round" markerEnd={url(ID.ah)} filter={url(ID.wob)}>
          {paint.length > 0 && <path d="M772,206 Q748,236 764,262" />}
          {transferOn && <path d="M780,548 Q800,530 786,512" />}
        </g>
      )}

      <g fontFamily={HAND} fill={INK} textAnchor="middle">
        <text x={780} y={164} fontSize={22}>{colorLine1}</text>
        <text x={780} y={192} fontSize={line2Fit.size} {...squeeze(line2Fit.textLength)}>{colorLine2}</text>
        <text x={780} y={578} fontSize={23}>{transferOn ? `TRANSFER: ${transfer.name.toUpperCase()}` : ''}</text>
      </g>

      {/* Top view */}
      <g transform="translate(780 388) scale(1.12)">
        <path d={form.top} fill="#5A3A20" opacity={0.2} transform="translate(9 13)" filter={url(ID.soft)} />
        <path d={form.top} fill={shell.hex} />
        <g clipPath={url(ID.topCut)}>
          {transferOn && <rect x={-120} y={-120} width={240} height={240} fill={url(ID.pat(transfer.id))} opacity={0.9} />}
          {/* The first layer applied ends up outermost, so it is drawn last (on top). */}
          {paint.slice().reverse().map((l) => (
            <PaintLayerPath key={l.key} pattern={l.pattern} place={l.place} seed={l.seed} hex={colorOf(l.color).hex} />
          ))}
          {form.id === 'kegle' && (
            <g stroke="#FFFFFF" strokeWidth={2.5} strokeLinecap="round" filter={url(ID.wob)}>
              <path d="M0,0 L0,-72 M0,0 L51,-51 M0,0 L72,0 M0,0 L51,51 M0,0 L0,72 M0,0 L-51,51 M0,0 L-72,0 M0,0 L-51,-51" opacity={0.35} />
            </g>
          )}
          {form.id === 'kirsebaer' && (
            <g fill="none" stroke="#FFFFFF" strokeWidth={3} filter={url(ID.wob)}>
              <circle cx={-18} cy={20} r={22} opacity={0.4} /><circle cx={22} cy={24} r={20} opacity={0.4} />
              <path d="M-14,0 Q-4,-40 18,-52 M20,6 Q16,-30 18,-52" opacity={0.4} />
            </g>
          )}
          <ellipse cx={-34} cy={-40} rx={30} ry={13} fill="#FFFFFF" opacity={0.38} transform="rotate(-32 -34 -40)" />
        </g>
        <path d={form.top} fill="none" stroke={INK} strokeWidth={1.6} strokeLinejoin="round" filter={url(ID.wob)} />
      </g>

      <text x={940} y={620} textAnchor="end" fontFamily={HAND} fontSize={18} fill="#9A7E66">harder choco loco · 2026</text>
    </svg>
  );
});
