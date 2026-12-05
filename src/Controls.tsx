import type { Dispatch } from 'react';
import {
  COLORS, FLAVORS, FORMS, LIGHT_INK, MAX_PAINT, PATTERNS, PLACES, SHELLS, TRANSFERS,
  colorOf, formOf, patternOf, placeOf, type Color,
} from './data';
import { applyPaint, type Action, type State } from './state';
import { applyLabel } from './texts';

interface Props {
  state: State;
  dispatch: Dispatch<Action>;
}

export function FormPicker({ state, dispatch }: Props) {
  return (
    <div className="grid-forms">
      {FORMS.map((f) => {
        const on = f.id === state.form;
        return (
          <button key={f.id} type="button" className="opt opt-form" aria-pressed={on} onClick={() => dispatch({ type: 'set', patch: { form: f.id } })}>
            <svg width="38" height="38" viewBox="-110 -110 220 220" aria-hidden="true"><path d={f.top} fill={on ? '#8E1F24' : '#3E2418'} /></svg>
            <span>{f.name}</span>
          </button>
        );
      })}
    </div>
  );
}

export function ShellPicker({ state, dispatch }: Props) {
  return (
    <div className="row-wrap">
      {SHELLS.map((s) => (
        <button key={s.id} type="button" className="opt pill opt-shell" aria-pressed={s.id === state.shell} disabled={!!s.out}
          onClick={() => { if (!s.out) dispatch({ type: 'set', patch: { shell: s.id } }); }}>
          <span className="dot" style={{ background: s.hex }} />
          <span className="opt-shell-name">{s.name}</span>
          {s.out && <span className="opt-note">udsolgt</span>}
        </button>
      ))}
    </div>
  );
}

function Swatch({ c, on, onPick }: { c: Color; on: boolean; onPick: () => void }) {
  return (
    <button type="button" className="opt opt-color" aria-pressed={on} onClick={onPick}>
      <span className="swatch" style={{ background: c.hex, color: LIGHT_INK.includes(c.id) ? '#2A1A12' : '#FFFFFF' }} aria-hidden="true">{on ? '✓' : ''}</span>
      <span>{c.name}</span>
    </button>
  );
}

export function ApplyButton({ state, dispatch, className = '' }: Props & { className?: string }) {
  const full = state.paint.length >= MAX_PAINT;
  return (
    <button type="button" className={`btn-apply ${className}`} disabled={full} onClick={() => applyPaint(state, dispatch)}>
      <span className="ellipsis">Påfør {applyLabel(state)}</span>
    </button>
  );
}

export function PaintBuilder({ state, dispatch, showApply }: Props & { showApply: boolean }) {
  const paint = state.paint.slice(0, MAX_PAINT);
  const set = (patch: Partial<State>) => dispatch({ type: 'set', patch });
  return (
    <>
      <p className="hint">Byg mønstret op lag for lag, som i formen. Det første lag du påfører, ligger yderst på chokoladen.</p>
      <div className="sub-label" id="lbl-pattern">Mønster</div>
      <div className="row-wrap" role="group" aria-labelledby="lbl-pattern">
        {PATTERNS.map((m) => (
          <button key={m.id} type="button" className="opt pill" aria-pressed={m.id === state.bPattern} onClick={() => set({ bPattern: m.id })}>{m.name}</button>
        ))}
      </div>
      <div className="sub-label" id="lbl-place">Placering</div>
      <div className="row-wrap" role="group" aria-labelledby="lbl-place">
        {PLACES.map((m) => (
          <button key={m.id} type="button" className="opt pill" aria-pressed={m.id === state.bPlace} onClick={() => set({ bPlace: m.id })}>{m.name}</button>
        ))}
      </div>
      <div className="sub-label" id="lbl-roxy">Farve · Roxy &amp; Rich, 56 g</div>
      <div className="grid-colors" role="group" aria-labelledby="lbl-roxy">
        {COLORS.filter((c) => c.g === 'roxy').map((c) => (
          <Swatch key={c.id} c={c} on={c.id === state.bColor} onPick={() => set({ bColor: c.id })} />
        ))}
      </div>
      <div className="sub-label" id="lbl-gem">Roxy Gemstone, 2,5 g og pulver</div>
      <div className="grid-colors" role="group" aria-labelledby="lbl-gem">
        {COLORS.filter((c) => c.g === 'gem').map((c) => (
          <Swatch key={c.id} c={c} on={c.id === state.bColor} onPick={() => set({ bColor: c.id })} />
        ))}
      </div>
      {showApply && <ApplyButton state={state} dispatch={dispatch} />}
      <div className="paint-head">
        <div className="sub-label">Påførte lag · {paint.length} af 8</div>
        <button type="button" className="btn-ghost" onClick={() => dispatch({ type: 'clearPaint' })}>Fjern alle</button>
      </div>
      {paint.length === 0 && <p className="hint">Ingen lag endnu. Chokoladen er blank.</p>}
      {paint.length > 0 && (
        <ol className="paint-rows">
          {paint.map((l, i) => {
            const c = colorOf(l.color), m = patternOf(l.pattern), pl = placeOf(l.place);
            return (
              <li key={l.key} className="paint-row">
                <span className="paint-num">{i + 1}</span>
                <span className="dot dot-sm" style={{ background: c.hex }} />
                <span className="paint-text">{`${m.name} · ${c.name} · ${pl.name.toLowerCase()}`}</span>
                <button type="button" className="btn-ghost btn-ghost-red" aria-label={`Fjern lag ${i + 1}, ${m.name} i ${c.name}`}
                  onClick={() => dispatch({ type: 'removePaint', key: l.key })}>Fjern</button>
              </li>
            );
          })}
        </ol>
      )}
    </>
  );
}

export function TransferPicker({ state, dispatch }: Props) {
  const form = formOf(state.form);
  return (
    <>
      <div className="row-wrap">
        {TRANSFERS.map((t) => (
          <button key={t.id} type="button" className="opt pill" aria-pressed={t.id === state.transfer} onClick={() => dispatch({ type: 'set', patch: { transfer: t.id } })}>{t.name}</button>
        ))}
      </div>
      {state.transfer !== 'ingen' && !form.magnet && (
        <p className="hint">Transfer sheets bruges med magnetformene. Vælg Magnet (firkant) eller Magnet (diamant) for at få mønstret på.</p>
      )}
    </>
  );
}

export function FlavorPicker({ state, dispatch }: Props) {
  return (
    <div className="grid-flavors">
      {FLAVORS.map((v) => (
        <button key={v.id} type="button" className="opt opt-flavor" aria-pressed={v.id === state.flavor} onClick={() => dispatch({ type: 'set', patch: { flavor: v.id } })}>
          <span className="opt-flavor-name">{v.name}</span>
          <span className="opt-flavor-sub">{v.layers.map((l) => l.n).join(' · ')}</span>
        </button>
      ))}
    </div>
  );
}
