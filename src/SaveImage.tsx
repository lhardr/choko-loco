import { useEffect, useRef, useState } from 'react';
import { fillingOf } from './data';
import { downloadBlob, renderDrawingPng, shareFile, slugify } from './exportPng';
import type { Design } from './state';

type Status = 'idle' | 'busy' | 'error';

/** Phones and tablets get the share sheet, which needs the PNG ready while the tap still counts. */
const coarse = () => typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches;

/**
 * "Gem billede": PNG of the drawing. On touch devices the PNG is rendered ahead
 * (shortly after the design stops changing), so the tap can open the share sheet at once;
 * iOS refuses navigator.share() once the tap's user activation has run out.
 */
export function SaveImageButton({ design, className = '' }: { design: Design; className?: string }) {
  const [status, setStatus] = useState<Status>('idle');
  const [shareAgain, setShareAgain] = useState<string | null>(null);
  const ready = useRef<{ key: string; file: File } | null>(null);
  const key = JSON.stringify(design);
  const title = design.name.trim() || fillingOf(design.flavor, design.combo).label;
  const fileName = `${slugify(title)}.png`;

  const render = async () => {
    const blob = await renderDrawingPng();
    const file = new File([blob], fileName, { type: 'image/png' });
    ready.current = { key, file };
    return file;
  };

  useEffect(() => {
    if (!coarse()) return;
    // Wait for the drawing to settle (and its fonts to load) before rendering ahead.
    const t = setTimeout(() => {
      if (ready.current?.key !== key) render().catch(() => { /* rendered again on tap */ });
    }, 1500);
    return () => clearTimeout(t);
  }, [key]); // eslint-disable-line react-hooks/exhaustive-deps

  const deliver = async (file: File) => {
    const shared = shareFile(file, title);
    if (!shared) { downloadBlob(file, file.name); return; }
    try {
      await shared;
    } catch (e) {
      const name = e instanceof DOMException ? e.name : '';
      if (name === 'AbortError') return; // the guest closed the share sheet
      if (name === 'NotAllowedError') { setShareAgain(key); return; } // tap too old: the next tap shares at once
      downloadBlob(file, file.name);
    }
  };

  const onClick = async () => {
    if (status === 'busy') return;
    setShareAgain(null);
    const cached = ready.current?.key === key ? ready.current.file : null;
    if (cached) {
      // No await before this call: it must run inside the tap's user activation.
      setStatus('idle');
      await deliver(cached);
      return;
    }
    setStatus('busy');
    try {
      const file = await render();
      setStatus('idle');
      await deliver(file);
    } catch {
      setStatus('error');
    }
  };

  const label = status === 'busy' ? 'Gemmer …' : shareAgain === key ? 'Del billede' : 'Gem billede';
  return (
    <span className="save-wrap">
      <button type="button" className={`btn-surprise btn-save ${className}`} onClick={onClick} aria-busy={status === 'busy'}>{label}</button>
      <span className="save-msg" role="status">{status === 'error' ? 'Billedet kunne ikke gemmes. Prøv igen.' : ''}</span>
    </span>
  );
}
