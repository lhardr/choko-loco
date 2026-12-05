import { useCallback, useId, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore, type ReactNode } from 'react';
import { Box } from './Box';
import { ApplyButton, ComboPicker, FlavorPicker, FormPicker, PaintBuilder, ShellPicker, TransferPicker } from './Controls';
import { flavorOf, formOf, MAX_COMBO, MAX_PAINT, shellOf, transferOf } from './data';
import { Drawing } from './Drawing';
import { SaveImageButton } from './SaveImage';
import { newKey, randomDesign, useChoko, type Design } from './state';

/** Two columns (iPad landscape, desktop) from this width; below it the phone/iPad-portrait layout. */
const WIDE_QUERY = '(min-width: 1000px)';

function useMediaQuery(query: string) {
  const subscribe = useCallback((cb: () => void) => {
    const mq = window.matchMedia(query);
    mq.addEventListener('change', cb);
    return () => mq.removeEventListener('change', cb);
  }, [query]);
  return useSyncExternalStore(subscribe, () => window.matchMedia(query).matches, () => false);
}

/**
 * Sticky sidebar that never hides its own bottom: when the column is taller than the
 * viewport it sticks with its bottom edge in view instead of its top.
 */
function useStickyColumn(enabled: boolean) {
  const ref = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el || !enabled) return;
    const update = () => { el.style.top = `${Math.min(16, window.innerHeight - el.offsetHeight - 16)}px`; };
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    window.addEventListener('resize', update);
    return () => { ro.disconnect(); window.removeEventListener('resize', update); el.style.top = ''; };
  }, [enabled]);
  return ref;
}

type SectionId = 'form' | 'skal' | 'moenstre' | 'transfer' | 'smag' | 'kombiner';

function Section({ id, title, summary, collapsible, open, onToggle, children }: {
  id: SectionId; title: string; summary: string; collapsible: boolean; open: boolean; onToggle: (id: SectionId) => void; children: ReactNode;
}) {
  const panelId = `panel-${id}`;
  if (!collapsible) {
    return (
      <section className="ctl-section" aria-labelledby={`h-${id}`}>
        <h2 className="sec-label" id={`h-${id}`}>{title}</h2>
        {children}
      </section>
    );
  }
  return (
    <section className={`ctl-section acc${open ? ' acc-open' : ''}`}>
      <h2 className="acc-h">
        <button type="button" className="acc-btn" aria-expanded={open} aria-controls={panelId} onClick={() => onToggle(id)}>
          <span className="sec-label">{title}</span>
          <span className="acc-summary">{summary}</span>
          <svg className="acc-chev" width="18" height="18" viewBox="0 0 18 18" aria-hidden="true"><path d="M4,7 L9,12 L14,7" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" /></svg>
        </button>
      </h2>
      <div id={panelId} className="acc-panel" hidden={!open}>{children}</div>
    </section>
  );
}

function Logo({ size }: { size: number }) {
  return (
    <svg width={size} height={size} viewBox="-32 -32 64 64" aria-hidden="true" className="logo">
      <g stroke="#D9A441" strokeWidth="2.4" strokeLinecap="round" fill="none">
        <path d="M0,-28 V28 M-24,-14 L24,14 M-24,14 L24,-14" />
        <path d="M-6,-22 L0,-16 L6,-22 M-6,22 L0,16 L6,22 M-22,-5 L-14,-8 L-16,-16 M22,5 L14,8 L16,16 M-22,5 L-14,8 L-16,16 M22,-5 L14,-8 L16,-16" />
      </g>
    </svg>
  );
}

export default function App() {
  const [state, dispatch] = useChoko();
  const wide = useMediaQuery(WIDE_QUERY);
  const [open, setOpen] = useState<SectionId | null>('form');
  const [announce, setAnnounce] = useState('');
  const stickyRef = useStickyColumn(wide);
  const nameId = useId();

  const { form, shell, transfer, flavor, combo, name, paint } = state;
  const design: Design = useMemo(() => ({ form, shell, transfer, flavor, combo, name, paint }), [form, shell, transfer, flavor, combo, name, paint]);

  const toggle = (id: SectionId) => setOpen((cur) => (cur === id ? null : id));
  const surprise = () => dispatch({ type: 'surprise', design: randomDesign() });
  const addToBox = () => {
    dispatch({ type: 'addToBox', key: newKey() });
    setAnnounce(`Æsken · ${state.box.length + 1} stk.`);
  };

  const sectionProps = { collapsible: !wide, onToggle: toggle };
  const controls = (
    <>
      <div className="field">
        <label htmlFor={nameId} className="sec-label">Navn på kreationen</label>
        <input id={nameId} type="text" value={state.name} placeholder="fx Mormors juleguf" autoComplete="off" enterKeyHint="done"
          onChange={(e) => dispatch({ type: 'set', patch: { name: e.target.value } })} />
      </div>
      <Section id="form" title="1 · Form" summary={formOf(state.form).name} open={open === 'form'} {...sectionProps}>
        <FormPicker state={state} dispatch={dispatch} />
      </Section>
      <Section id="skal" title="2 · Chokolade til skallen" summary={shellOf(state.shell).name} open={open === 'skal'} {...sectionProps}>
        <ShellPicker state={state} dispatch={dispatch} />
      </Section>
      <Section id="moenstre" title="3 · Mønstre i kakaosmør" summary={`${Math.min(state.paint.length, MAX_PAINT)} af 8`} open={open === 'moenstre'} {...sectionProps}>
        <PaintBuilder state={state} dispatch={dispatch} showApply={wide} />
      </Section>
      <Section id="transfer" title="4 · Transfer sheet" summary={transferOf(state.transfer).name} open={open === 'transfer'} {...sectionProps}>
        <TransferPicker state={state} dispatch={dispatch} />
      </Section>
      <Section id="smag" title="5 · Smag" summary={state.combo.length ? 'Egen kombination' : flavorOf(state.flavor).name} open={open === 'smag'} {...sectionProps}>
        <FlavorPicker state={state} dispatch={dispatch} />
      </Section>
      <Section id="kombiner" title={wide ? '6 · Kombiner selv (max tre)' : '6 · Kombiner selv'}
        summary={state.combo.length ? `${state.combo.length} af ${MAX_COMBO}` : 'Ingen'} open={open === 'kombiner'} {...sectionProps}>
        <ComboPicker state={state} dispatch={dispatch} />
      </Section>
    </>
  );

  const sketchbook = (
    <div className="table" aria-label="Skitsebogen" role="region">
      <div className="notebook">
        <div className="ribbon" aria-hidden="true" />
        <Drawing design={design} />
      </div>
    </div>
  );

  return (
    <div className={`app ${wide ? 'is-wide' : 'is-narrow'}`}>
      <header className="header">
        <Logo size={wide ? 64 : 40} />
        <div className="header-text">
          <div className="eyebrow">Julebatch 2026 · Valby</div>
          <h1>Harders Choko Loco Designer</h1>
          <p className="lede">Vælg form, chokolade, farver og fyld. Så tegner vi din chokolade i skitsebogen, og du kan lægge den i æsken.</p>
        </div>
        <div className="header-actions">
          <button type="button" className="btn-surprise" onClick={surprise}>Overrask mig</button>
          <SaveImageButton design={design} />
          {wide && <button type="button" className="btn-primary" onClick={addToBox}>Læg i æsken</button>}
        </div>
      </header>

      {wide ? (
        <main className="main-wide">
          <section className="card controls" aria-label="Vælg din chokolade">{controls}</section>
          <div className="sketch-col" ref={stickyRef}>
            {sketchbook}
            <Box box={state.box} dispatch={dispatch} />
          </div>
        </main>
      ) : (
        <main className="main-narrow">
          <div className="sketch-sticky">{sketchbook}</div>
          <section className="card controls" aria-label="Vælg din chokolade">{controls}</section>
          <Box box={state.box} dispatch={dispatch} />
        </main>
      )}

      {!wide && (
        <div className="bottom-bar" role="toolbar" aria-label="Handlinger">
          <ApplyButton state={state} dispatch={dispatch} className="bar-apply" />
          <button type="button" className="btn-primary bar-box" onClick={addToBox}>Læg i æsken</button>
        </div>
      )}
      <div className="sr-only" aria-live="polite">{announce}</div>
    </div>
  );
}
