import { useEffect, useRef, type Dispatch } from 'react';
import { colorOf, fillingOf, formOf, shellOf } from './data';
import type { Action, BoxItem } from './state';

function BoxCard({ b, onLoad }: { b: BoxItem; onLoad: () => void }) {
  const bf = formOf(b.form), bs = shellOf(b.shell), bv = fillingOf(b.flavor, b.combo);
  const bc = b.paint.map((l) => colorOf(l.color));
  const c1 = bc[0] ? bc[0].hex : bs.hex;
  const c2 = bc[1] ? bc[1].hex : (bc[0] ? bc[0].hex : bs.hex);
  const title = b.name || bv.label;
  return (
    <li className="box-card">
      <svg width="72" height="72" viewBox="-115 -115 230 230" aria-hidden="true">
        <path d={bf.top} fill={bs.hex} stroke="#2A1F1A" strokeWidth={5} />
        <path d={bf.top} fill="none" stroke={c1} strokeWidth={22} opacity={0.85} transform="scale(0.62)" />
        <path d={bf.top} fill={c2} opacity={0.85} transform="scale(0.3)" />
      </svg>
      <div className="box-title">{title}</div>
      <div className="box-meta">{`${bf.name} · ${bs.name}` + (bv.custom ? ' · Egen kombination' : b.name ? ` · ${bv.label}` : '')}</div>
      <button type="button" className="btn-outline" onClick={onLoad} aria-label={`Vis igen: ${title}`}>Vis igen</button>
    </li>
  );
}

export function Box({ box, dispatch }: { box: BoxItem[]; dispatch: Dispatch<Action> }) {
  // On wide screens the grid scrolls inside its card; show the chocolate that was just added.
  const grid = useRef<HTMLUListElement>(null);
  const count = useRef(box.length);
  useEffect(() => {
    const g = grid.current;
    if (g && box.length > count.current && g.scrollHeight > g.clientHeight) g.scrollTop = g.scrollHeight;
    count.current = box.length;
  }, [box.length]);
  return (
    <section className="card box" aria-labelledby="box-h">
      <div className="box-head">
        <h2 id="box-h">Æsken · {box.length} stk.</h2>
        <button type="button" className="btn-ghost" onClick={() => dispatch({ type: 'clearBox' })}>Tøm æsken</button>
      </div>
      {box.length === 0 && <p className="box-empty">Æsken er tom. Design en chokolade og tryk på Læg i æsken.</p>}
      {box.length > 0 && (
        <ul className="box-grid" ref={grid}>
          {box.map((b) => (
            <BoxCard key={b.key} b={b} onLoad={() => dispatch({ type: 'load', item: b })} />
          ))}
        </ul>
      )}
    </section>
  );
}
