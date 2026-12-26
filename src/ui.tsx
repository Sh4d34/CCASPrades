import { ReactNode } from 'react'

export function Header({ title, onBack, right }: { title: string; onBack?: () => void; right?: ReactNode }) {
  return (
    <header className="hdr">
      {onBack ? <button className="hdr-back" onClick={onBack} aria-label="Retour">‹</button> : <span className="hdr-sp" />}
      <h1>{title}</h1>
      <span className="hdr-right">{right}</span>
    </header>
  )
}

export function Section({ title, children, aside }: { title: string; children: ReactNode; aside?: ReactNode }) {
  return (
    <section className="sec">
      <div className="sec-h"><h2>{title}</h2>{aside}</div>
      {children}
    </section>
  )
}

/** Choix unique sous forme de gros boutons */
export function Chips<T extends string>({ options, value, onChange, small }: { options: readonly T[]; value?: T; onChange: (v: T) => void; small?: boolean }) {
  return (
    <div className={'chips' + (small ? ' small' : '')}>
      {options.map(o => (
        <button key={o} type="button" className={'chip' + (o === value ? ' on' : '')} onClick={() => onChange(o)}>{o}</button>
      ))}
    </div>
  )
}

/** Choix multiple (tags) */
export function MultiChips({ options, values, onChange, labels }: { options: string[]; values: string[]; onChange: (v: string[]) => void; labels?: Record<string, string> }) {
  return (
    <div className="chips">
      {options.map(o => {
        const on = values.includes(o)
        return (
          <button key={o} type="button" className={'chip' + (on ? ' on' : '')}
            onClick={() => onChange(on ? values.filter(v => v !== o) : [...values, o])}>
            {on ? '✓ ' : ''}{labels?.[o] ?? o}
          </button>
        )
      })}
    </div>
  )
}

/** Compteur +/− à gros boutons */
export function Counter({ label, value, onChange, hint }: { label: string; value: number; onChange: (n: number) => void; hint?: string }) {
  return (
    <div className="counter">
      <div className="counter-l"><span>{label}</span>{hint && <small>{hint}</small>}</div>
      <button type="button" className="cbtn" onClick={() => onChange(Math.max(0, value - 1))} aria-label={`Moins ${label}`}>−</button>
      <output>{value}</output>
      <button type="button" className="cbtn plus" onClick={() => onChange(value + 1)} aria-label={`Plus ${label}`}>+</button>
    </div>
  )
}

export function Sheet({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  return (
    <div className="sheet-bg" onClick={onClose}>
      <div className="sheet" onClick={e => e.stopPropagation()} role="dialog" aria-label={title}>
        <div className="sheet-h"><h2>{title}</h2><button className="link" onClick={onClose}>Fermer</button></div>
        {children}
      </div>
    </div>
  )
}

/** Barres horizontales ; les effectifs de moins de `mask` personnes sont masqués (« < 5 ») */
export function Bars({ data, mask, unit }: { data: [string, number][]; mask?: number; unit?: string }) {
  const max = Math.max(1, ...data.map(d => d[1]))
  if (!data.length) return <p className="muted">Aucune donnée sur la période.</p>
  return (
    <div className="bars">
      {data.map(([k, v]) => {
        const hidden = mask !== undefined && v > 0 && v < mask
        return (
          <div className="bar-row" key={k}>
            <span className="bar-l">{k}</span>
            <span className="bar-t"><span className={'bar-f' + (hidden ? ' masked' : '')} style={{ width: hidden ? '8%' : `${(v / max) * 100}%` }} /></span>
            <span className="bar-v">{hidden ? `< ${mask}` : v}{unit && !hidden ? ` ${unit}` : ''}</span>
          </div>
        )
      })}
    </div>
  )
}

export function Avatar({ text, title }: { text: string; title?: string }) {
  return <span className="av" title={title}>{text}</span>
}
