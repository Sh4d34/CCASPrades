import { useState } from 'react'
import { useApp } from '../App'
import { actifs, addDays, frDate, frTime, isoDay, Rdv, setState, STATUTS_RDV, today, uid, useStore, userInit } from '../data'
import { Avatar, Chips, Header, MultiChips, Section, Sheet } from '../ui'

function lundi(d: Date) { const c = new Date(d); c.setDate(c.getDate() - ((c.getDay() + 6) % 7)); return c }

export default function Agenda() {
  const { me, go } = useApp()
  const s = useStore(x => x)
  const [vue, setVue] = useState<'Mes RDV' | 'Toute l’équipe'>('Mes RDV')
  const [jour, setJour] = useState(today())
  const [semaine, setSemaine] = useState(lundi(new Date()))
  const [sheet, setSheet] = useState(false)

  const mine = (r: Rdv) => vue === 'Toute l’équipe' || r.educateurs.includes(me.id)
  const jours = Array.from({ length: 7 }, (_, i) => isoDay(addDays(semaine, i)))
  const duJour = s.rdvs.filter(r => r.debut.slice(0, 10) === jour && mine(r)).sort((a, b) => a.debut.localeCompare(b.debut))
  const fiche = (id?: string) => s.fiches.find(f => f.id === id)

  const cycle = (r: Rdv) => {
    const next = STATUTS_RDV[(STATUTS_RDV.indexOf(r.statut) + 1) % STATUTS_RDV.length]
    setState(st => ({ ...st, rdvs: st.rdvs.map(x => (x.id === r.id ? { ...x, statut: next } : x)) }))
  }

  return (
    <>
      <Header title="Agenda" right={<button className="link" onClick={() => setSheet(true)}>＋ RDV</button>} />
      <div className="pad">
        <Chips options={['Mes RDV', 'Toute l’équipe'] as const} value={vue} onChange={setVue} small />
      </div>
      <div className="week">
        <button className="wk-nav" onClick={() => setSemaine(addDays(semaine, -7))}>‹</button>
        {jours.map(d => {
          const n = s.rdvs.filter(r => r.debut.slice(0, 10) === d && mine(r)).length
          return (
            <button key={d} className={'wk-d' + (d === jour ? ' on' : '') + (d === today() ? ' today' : '')} onClick={() => setJour(d)}>
              <small>{frDate(d, { weekday: 'short' })}</small><b>{Number(d.slice(8))}</b><i>{n ? '•'.repeat(Math.min(n, 4)) : ''}</i>
            </button>
          )
        })}
        <button className="wk-nav" onClick={() => setSemaine(addDays(semaine, 7))}>›</button>
      </div>

      <Section title={frDate(jour, { weekday: 'long', day: 'numeric', month: 'long' })}>
        {duJour.length === 0 && <p className="muted">Aucun RDV.</p>}
        {duJour.map(r => (
          <div key={r.id} className="rdv">
            <button className="rdv-main" onClick={() => r.ficheId && go({ name: 'fiche', id: r.ficheId })}>
              <strong className="row-time">{frTime(r.debut)}</strong>
              <span className="row-main"><b>{fiche(r.ficheId)?.pseudo ?? 'Sans fiche'}</b><small>{r.motif} · {r.lieu}{r.secteur ? ` (${r.secteur})` : ''}</small></span>
              <span className="avs">{r.educateurs.map(e => <Avatar key={e} text={userInit(s, e)} />)}</span>
            </button>
            <button className={'status st-' + STATUTS_RDV.indexOf(r.statut)} onClick={() => cycle(r)} title="Toucher pour changer le statut">{r.statut}</button>
          </div>
        ))}
        <p className="muted small">Touchez le statut pour le faire passer à Honoré, Reporté ou Non venu.</p>
      </Section>

      {sheet && <RdvSheet defaultDate={jour} onClose={() => setSheet(false)} />}
    </>
  )
}

/** Création d'un RDV en quelques touches ; signale les doublons d'intervention sur un même secteur */
export function RdvSheet({ ficheId, defaultDate, onClose }: { ficheId?: string; defaultDate?: string; onClose: () => void }) {
  const { me } = useApp()
  const s = useStore(x => x)
  const educs = s.users.filter(u => u.role === 'educateur')
  const [fid, setFid] = useState(ficheId)
  const [q, setQ] = useState('')
  const [date, setDate] = useState(defaultDate ?? today())
  const [heure, setHeure] = useState('14:00')
  const [eds, setEds] = useState([me.id])
  const [lieu, setLieu] = useState(actifs(s, 'lieuxRdv')[0])
  const [secteur, setSecteur] = useState<string>()
  const [motif, setMotif] = useState(actifs(s, 'motifsRdv')[0])

  const debut = new Date(`${date}T${heure}`).toISOString()
  const ext = lieu === 'Extérieur / Quartier'
  const doublons = ext && secteur ? s.rdvs.filter(r => r.debut.slice(0, 10) === date && r.secteur === secteur && Math.abs(Date.parse(r.debut) - Date.parse(debut)) < 3 * 3600e3) : []
  const fichesQ = s.fiches.filter(f => !q || f.pseudo.toLowerCase().includes(q.toLowerCase())).slice(0, 8)

  const save = () => {
    setState(st => ({ ...st, rdvs: [{ id: uid(), ficheId: fid, debut, dureeMin: 45, lieu, secteur: ext ? secteur : undefined, motif, educateurs: eds, statut: 'Prévu', auteur: me.id }, ...st.rdvs] }))
    onClose()
  }

  return (
    <Sheet title="Nouveau RDV" onClose={onClose}>
      {!ficheId && (
        <Section title="Personne">
          <input className="input" placeholder="Rechercher un pseudonyme" value={q} onChange={e => setQ(e.target.value)} />
          <Chips options={fichesQ.map(f => f.pseudo)} value={s.fiches.find(f => f.id === fid)?.pseudo} onChange={p => setFid(s.fiches.find(f => f.pseudo === p)?.id)} small />
        </Section>
      )}
      <Section title="Quand">
        <Chips options={['Aujourd’hui', 'Demain', 'Après-demain'] as const}
          value={date === today() ? 'Aujourd’hui' : date === isoDay(addDays(new Date(), 1)) ? 'Demain' : date === isoDay(addDays(new Date(), 2)) ? 'Après-demain' : undefined}
          onChange={v => setDate(isoDay(addDays(new Date(), v === 'Aujourd’hui' ? 0 : v === 'Demain' ? 1 : 2)))} small />
        <div className="row-inputs">
          <input type="date" className="input" value={date} onChange={e => setDate(e.target.value)} />
          <input type="time" className="input" step={900} value={heure} onChange={e => setHeure(e.target.value)} />
        </div>
      </Section>
      <Section title="Éducateur·s assigné·s">
        <MultiChips options={educs.map(u => u.id)} labels={Object.fromEntries(educs.map(u => [u.id, u.prenom]))} values={eds} onChange={v => setEds(v.length ? v : [me.id])} />
      </Section>
      <Section title="Lieu">
        <Chips options={actifs(s, 'lieuxRdv')} value={lieu} onChange={setLieu} small />
        {ext && <Chips options={actifs(s, 'secteurs')} value={secteur} onChange={setSecteur} small />}
        {doublons.length > 0 && (
          <p className="warnbox">⚠ Déjà prévu sur ce secteur ce jour-là : {doublons.map(d => `${d.educateurs.map(e => userInit(s, e)).join('+')} à ${frTime(d.debut)}`).join(', ')}. Regrouper ?</p>
        )}
      </Section>
      <Section title="Motif">
        <Chips options={actifs(s, 'motifsRdv')} value={motif} onChange={setMotif} small />
      </Section>
      <button className="big primary" onClick={save}>Créer le RDV</button>
    </Sheet>
  )
}
