import { useState } from 'react'
import { useApp } from '../App'
import { setState, useStore } from '../data'
import { Header, Section } from '../ui'

// Les 7 blocs de la fiche « Indicateurs indispensables », à cocher en atelier de co-construction
const BLOCS: [string, string, string][] = [
  ['01', 'Activité', 'Sorties, heures de présence sociale, terrain / hors terrain, créneaux (semaine / week-end, jour / soir), transmissions écrites.'],
  ['02', 'Public', 'Passages et file active, nouveaux contacts, tranches d’âge, composition du ménage (dont animal), origine du contact.'],
  ['03', 'Territoire', 'Secteur ou quartier (sans GPS), zones couvertes et peu visitées, lieu de vie observé.'],
  ['04', 'Besoins (multi-choix)', 'Droits / administratif, logement et 115, santé en grandes catégories, jeunesse / scolaire, isolement / sécurité.'],
  ['05', 'Orientations', 'Partenaire sollicité, boucle fermée (proposée → acceptée → aboutie / échec + motif), bascules vers le CCAS ou le droit commun.'],
  ['06', 'Parcours & impacts', 'Alertes perdus de vue, évolution (dégradée / stable / améliorée), retour vers, signaux faibles anonymisés.'],
  ['07', 'Logistique, urgence & numérique', 'Dotations, mises à l’abri (acceptées / refusées), propositions d’inscription au registre, contacts en ligne convertis.'],
]

export default function Atelier() {
  const { back } = useApp()
  const a = useStore(s => s.atelier)
  const [copied, setCopied] = useState(false)
  const set = (patch: Partial<typeof a>) => setState(st => ({ ...st, atelier: { ...st.atelier, ...patch } }))
  const resume = () => [
    'Atelier de co-construction – indicateurs retenus en V1',
    ...BLOCS.map(([n, t]) => `${a.blocs[n] ? '[x]' : '[ ]'} ${n} ${t}`),
    '', 'Notes et ajustements :', a.notes || '(aucune)',
  ].join('\n')

  return (
    <>
      <Header title="Atelier : indicateurs V1" onBack={back} />
      <p className="muted small pad">Cochez les blocs à inclure dans la première version. Tout est déjà présent dans le prototype pour être testé.</p>
      <div className="list">
        {BLOCS.map(([n, t, d]) => (
          <button key={n} className={'bloc' + (a.blocs[n] ? ' on' : '')} onClick={() => set({ blocs: { ...a.blocs, [n]: !a.blocs[n] } })}>
            <span className="bloc-n">{a.blocs[n] ? '✓' : n}</span>
            <span className="row-main"><b>{t}</b><small>{d}</small></span>
          </button>
        ))}
      </div>
      <Section title="Notes & ajustements de l’équipe">
        <textarea className="input" rows={5} value={a.notes} onChange={e => set({ notes: e.target.value })}
          placeholder="Seuils d’alerte, libellés de secteurs, listes déroulantes, indicateurs complémentaires…" />
      </Section>
      <div className="big-actions">
        <button className="big primary" onClick={() => { navigator.clipboard?.writeText(resume()); setCopied(true) }}>{copied ? 'Résumé copié ✓' : 'Copier le résumé de l’atelier'}</button>
      </div>
    </>
  )
}
