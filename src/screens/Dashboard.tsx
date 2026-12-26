import { useState } from 'react'
import { useApp } from '../App'
import { actifs, addDays, daysBetween, isoDay, perdusDeVue, today, useStore } from '../data'
import { Bars, Chips, Header, Section } from '../ui'

const PERIODES = ['Semaine', 'Mois', 'Trimestre', 'Année'] as const
type Periode = (typeof PERIODES)[number]
const JOURS: Record<Periode, number> = { Semaine: 7, Mois: 30, Trimestre: 91, Année: 365 }
const MASK = 5 // seuil de masquage des petits effectifs (anti ré-identification)

function count<T>(items: T[], key: (x: T) => string | string[]): [string, number][] {
  const m = new Map<string, number>()
  for (const it of items) for (const k of ([] as string[]).concat(key(it))) m.set(k, (m.get(k) ?? 0) + 1)
  return [...m.entries()].sort((a, b) => b[1] - a[1])
}

export default function Dashboard() {
  const { me, back, logout } = useApp()
  const s = useStore(x => x)
  const [p, setP] = useState<Periode>('Trimestre')
  const [sect, setSect] = useState('Tous les secteurs')
  const from = isoDay(addDays(new Date(), -JOURS[p] + 1))
  const inP = (d: string) => d.slice(0, 10) >= from && d.slice(0, 10) <= today()
  const okS = (x: string) => sect === 'Tous les secteurs' || x === sect

  const mar = s.maraudes.filter(m => inP(m.date) && okS(m.secteur))
  const terrain = mar.filter(m => m.terrain)
  const h = (ms: typeof mar) => Math.round(ms.reduce((a, m) => a + m.dureeMin, 0) / 60)
  const sum = (k: 'personnes' | 'nouveaux' | 'enquetes' | 'veille' | 'enLigne' | 'abriAcceptees' | 'abriRefusees' | 'appels115' | 'propositionsRegistre') => mar.reduce((a, m) => a + m[k], 0)
  const soirWe = mar.filter(m => m.creneau === 'Soirée' || [0, 6].includes(new Date(m.date + 'T12:00').getDay())).length

  const fichesS = s.fiches.filter(f => okS(f.secteur))
  const passages = s.passages.filter(x => inP(x.date) && fichesS.some(f => f.id === x.ficheId))
  const fileActiveIds = new Set(passages.map(x => x.ficheId))
  const fileActive = fichesS.filter(f => fileActiveIds.has(f.id))
  // « retour vers » : personne revue pendant la période après une absence au-delà du seuil
  const retours = fileActive.filter(f => {
    const ds = s.passages.filter(x => x.ficheId === f.id).map(x => x.date).sort()
    return ds.some((d, i) => i > 0 && inP(d) && daysBetween(ds[i - 1], d) >= s.seuilPerdusDeVue)
  }).length
  const orients = s.orientations.filter(o => inP(o.date) && fichesS.some(f => f.id === o.ficheId))
  const passerelles = s.notes.filter(n => n.type === 'passerelle' && inP(n.date) && fichesS.some(f => f.id === n.ficheId)).length
  const dotations = new Map<string, number>()
  mar.forEach(m => Object.entries(m.dotations).forEach(([k, v]) => dotations.set(k, (dotations.get(k) ?? 0) + v)))
  const pdv = perdusDeVue(s).filter(x => okS(x.fiche.secteur)).length

  const kpis: [string, number | string][] = [
    ['Sorties', mar.length], ['Heures de présence sociale', h(terrain)], ['Heures hors terrain', h(mar.filter(m => !m.terrain))],
    ['Personnes rencontrées (compteurs maraude)', sum('personnes')], ['Nouveaux contacts', sum('nouveaux')], ['File active (personnes uniques)', fileActive.length],
    ['Sorties en soirée ou week-end', soirWe], ['Retour vers (revus après absence)', retours], [`Perdus de vue (≥ ${s.seuilPerdusDeVue} j)`, pdv],
  ]
  const repartitions: [string, [string, number][]][] = [
    ['Tranche d’âge', count(fileActive, f => f.tranche)],
    ['Mode d’accroche', count(fileActive, f => f.accroche)],
    ['Origine (orienteur)', count(fileActive, f => f.orienteur)],
    ['Difficultés (multi-choix)', count(fileActive, f => f.difficultes)],
    ['Composition du ménage', count(fileActive, f => f.menage + (f.animal ? ' + animal' : ''))],
    ['Lieu de vie observé', count(fileActive, f => f.lieuVie)],
    ['Évolution', count(fileActive, f => f.evolution)],
  ]
  const funnel: [string, number][] = [
    ['Proposées', orients.length], ['Acceptées', orients.filter(o => o.statut === 'Acceptée' || o.statut === 'Aboutie').length],
    ['Abouties', orients.filter(o => o.statut === 'Aboutie').length], ['Échecs', orients.filter(o => o.statut === 'Échec').length],
  ]
  const heuresSecteur: [string, number][] = actifs(s, 'secteurs').map(x => [x, Math.round(terrain.filter(m => m.secteur === x).reduce((a, m) => a + m.dureeMin, 0) / 60)] as [string, number]).filter(x => sect === 'Tous les secteurs' || x[0] === sect).sort((a, b) => b[1] - a[1])
  const logistique: [string, number][] = [...dotations.entries(), ['Mises à l’abri acceptées', sum('abriAcceptees')], ['Mises à l’abri refusées', sum('abriRefusees')], ['Appels au 115', sum('appels115')], ['Propositions registre vulnérables', sum('propositionsRegistre')], ['Contacts en ligne → rencontre', sum('enLigne')], ['Enquêtes / questionnaires', sum('enquetes')], ['Visites de veille', sum('veille')]]

  const exportCsv = () => {
    const mask = (v: number) => (v > 0 && v < MASK ? `<${MASK}` : String(v))
    const lines = [['Bloc', 'Indicateur', 'Valeur'], ['Période', `${p} du ${from} au ${today()}`, sect], ...kpis.map(([k, v]) => ['Activité', k, String(v)]),
      ...repartitions.flatMap(([t, d]) => d.map(([k, v]) => [t, k, mask(v)])), ...funnel.map(([k, v]) => ['Orientations', k, String(v)]),
      ['Orientations', 'Passerelles Millésime', String(passerelles)], ...heuresSecteur.map(([k, v]) => ['Heures par secteur', k, String(v)]), ...logistique.map(([k, v]) => ['Logistique', k, String(v)])]
    const csv = '\ufeff' + lines.map(l => l.map(c => `"${c.replace(/"/g, '""')}"`).join(';')).join('\n')
    const a = document.createElement('a')
    a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }))
    a.download = `bilan-travail-de-rue-${p.toLowerCase()}-${today()}.csv`
    a.click()
  }

  return (
    <>
      <Header title="Tableau de bord" onBack={me.role === 'coordination' ? undefined : back} right={me.role === 'coordination' ? <button className="link" onClick={logout}>Quitter</button> : undefined} />
      <p className="muted small pad">Statistiques 100 % anonymes : aucun pseudonyme, aucune note, aucune statistique par éducateur. Effectifs de moins de {MASK} personnes masqués.</p>
      <div className="pad no-print">
        <Chips options={PERIODES} value={p} onChange={setP} small />
        <Chips options={['Tous les secteurs', ...actifs(s, 'secteurs')]} value={sect} onChange={setSect} small />
      </div>

      <div className="kpis">
        {kpis.map(([k, v]) => <div key={k} className="kpi"><b>{v}</b><small>{k}</small></div>)}
      </div>

      <Section title="Heures de présence sociale par secteur"><Bars data={heuresSecteur} unit="h" /></Section>
      {repartitions.map(([t, d]) => <Section key={t} title={`${t} – file active`}><Bars data={d} mask={MASK} /></Section>)}
      <Section title={`Orientations (boucle fermée) · ${passerelles} passerelle${passerelles > 1 ? 's' : ''} Millésime`}><Bars data={funnel} /></Section>
      <Section title="Logistique, urgence et numérique"><Bars data={logistique.filter(x => x[1] > 0)} /></Section>

      <div className="big-actions no-print">
        <button className="big primary" onClick={exportCsv}>Exporter en CSV (Excel)</button>
        <button className="big" onClick={() => window.print()}>Exporter en PDF (impression)</button>
      </div>
    </>
  )
}
