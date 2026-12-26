import { useEffect, useState } from 'react'
import { useApp } from '../App'
import { actifs, addDays, Creneau, CRENEAUX, isoDay, Maraude, setState, today, uid, useStore } from '../data'
import { Chips, Counter, Header, MultiChips, Section } from '../ui'

const DUREES = ['1 h', '1 h 30', '2 h', '2 h 30', '3 h', '4 h'] as const
const DUREE_MIN: Record<string, number> = { '1 h': 60, '1 h 30': 90, '2 h': 120, '2 h 30': 150, '3 h': 180, '4 h': 240 }

function creneauParDefaut(): Creneau {
  const h = new Date().getHours()
  return h < 12 ? 'Matin' : h < 16 ? 'Après-midi' : h < 19 ? 'Fin de journée' : 'Soirée'
}

export default function MaraudeForm() {
  const { me, go, back } = useApp()
  const s = useStore(x => x)
  const educs = s.users.filter(u => u.role === 'educateur')
  const secteurs = actifs(s, 'secteurs')

  const [start] = useState(Date.now())
  const [elapsed, setElapsed] = useState(0)
  const [saved, setSaved] = useState<number | null>(null)
  useEffect(() => { const t = setInterval(() => setElapsed(Math.round((Date.now() - start) / 1000)), 1000); return () => clearInterval(t) }, [start])

  const [jour, setJour] = useState<'Aujourd’hui' | 'Hier' | 'Autre'>('Aujourd’hui')
  const [autreDate, setAutreDate] = useState(today())
  const [creneau, setCreneau] = useState<Creneau>(creneauParDefaut())
  const [duree, setDuree] = useState<string>('2 h')
  const [terrain, setTerrain] = useState(true)
  const [eds, setEds] = useState<string[]>([me.id])
  const [secteur, setSecteur] = useState<string | undefined>()
  const [c, setC] = useState({ personnes: 0, nouveaux: 0, enquetes: 0, veille: 0, enLigne: 0 })
  const [obs, setObs] = useState('')
  const [showObs, setShowObs] = useState(false)
  const [showLog, setShowLog] = useState(false)
  const [showPass, setShowPass] = useState(false)
  const [dot, setDot] = useState<Record<string, number>>({})
  const [log, setLog] = useState({ abriAcceptees: 0, abriRefusees: 0, appels115: 0, propositionsRegistre: 0 })
  const [vus, setVus] = useState<string[]>([])

  const date = jour === 'Aujourd’hui' ? today() : jour === 'Hier' ? isoDay(addDays(new Date(), -1)) : autreDate
  const fichesSecteur = s.fiches.filter(f => !secteur || f.secteur === secteur).sort((a, b) => a.pseudo.localeCompare(b.pseudo))

  const save = () => {
    if (!secteur) return
    const m: Maraude = {
      id: uid(), date, creneau, dureeMin: DUREE_MIN[duree], terrain, educateurs: eds, secteur,
      ...c, personnes: Math.max(c.personnes, c.nouveaux, vus.length), dotations: dot, ...log,
      observation: obs, auteur: me.id, createdAt: new Date().toISOString(),
    }
    setState(st => ({
      ...st,
      maraudes: [m, ...st.maraudes],
      passages: [...vus.map(fid => ({ id: uid(), ficheId: fid, date, auteur: me.id })), ...st.passages],
    }))
    setSaved(elapsed)
  }

  if (saved !== null) {
    return (
      <>
        <Header title="Maraude enregistrée" />
        <div className="done">
          <div className="done-i">✓</div>
          <p>Saisie en <strong>{saved} secondes</strong>{saved <= 30 ? ' – objectif tenu.' : '.'}</p>
          <p className="muted">Enregistrée sur ce téléphone ; dans la vraie application, elle partirait chiffrée au retour du réseau.</p>
          <button className="big primary" onClick={() => go({ name: 'home' })}>Retour à l’accueil</button>
          <button className="big" onClick={() => go({ name: 'ficheNew' })}>＋ Créer une fiche pour un nouveau contact</button>
        </div>
      </>
    )
  }

  return (
    <>
      <Header title="Nouvelle maraude" onBack={back} right={<span className={'chrono' + (elapsed > 30 ? ' over' : '')}>⏱ {elapsed} s</span>} />

      <Section title="Quand">
        <Chips options={['Aujourd’hui', 'Hier', 'Autre'] as const} value={jour} onChange={setJour} />
        {jour === 'Autre' && <input type="date" className="input" value={autreDate} max={today()} onChange={e => setAutreDate(e.target.value)} />}
        <Chips options={CRENEAUX} value={creneau} onChange={setCreneau} small />
        <Chips options={DUREES} value={duree} onChange={setDuree} small />
        <Chips options={['Sur le terrain', 'Hors terrain'] as const} value={terrain ? 'Sur le terrain' : 'Hors terrain'} onChange={v => setTerrain(v === 'Sur le terrain')} small />
      </Section>

      <Section title="Qui">
        <MultiChips options={educs.map(u => u.id)} labels={Object.fromEntries(educs.map(u => [u.id, u.prenom]))} values={eds} onChange={v => setEds(v.length ? v : [me.id])} />
      </Section>

      <Section title="Où">
        <Chips options={secteurs} value={secteur} onChange={setSecteur} />
      </Section>

      <Section title="Compteurs">
        <Counter label="Personnes rencontrées" value={c.personnes} onChange={n => setC({ ...c, personnes: n })} />
        <Counter label="dont nouveaux contacts" value={c.nouveaux} onChange={n => setC({ ...c, nouveaux: n })} />
        <Counter label="Enquêtes / questionnaires" value={c.enquetes} onChange={n => setC({ ...c, enquetes: n })} />
        <Counter label="Visites de veille" hint="registre vulnérables" value={c.veille} onChange={n => setC({ ...c, veille: n })} />
        <Counter label="Contacts en ligne → rencontre" value={c.enLigne} onChange={n => setC({ ...c, enLigne: n })} />
      </Section>

      <div className="toggles">
        <button className={'tog' + (showPass ? ' on' : '')} onClick={() => setShowPass(!showPass)}>Personnes suivies vues {vus.length ? `(${vus.length})` : ''}</button>
        <button className={'tog' + (showLog ? ' on' : '')} onClick={() => setShowLog(!showLog)}>Logistique & urgence</button>
        <button className={'tog' + (showObs ? ' on' : '')} onClick={() => setShowObs(!showObs)}>Observation du secteur</button>
      </div>

      {showPass && (
        <Section title="Personnes suivies vues">
          <p className="muted small">Chaque personne cochée reçoit un passage daté : c’est ce qui alimente la file active et les alertes « perdus de vue ».</p>
          <MultiChips options={fichesSecteur.map(f => f.id)} labels={Object.fromEntries(fichesSecteur.map(f => [f.id, f.pseudo]))} values={vus} onChange={setVus} />
        </Section>
      )}

      {showLog && (
        <Section title="Logistique & urgence">
          {actifs(s, 'dotations').map(d => <Counter key={d} label={d} value={dot[d] ?? 0} onChange={n => setDot({ ...dot, [d]: n })} />)}
          <Counter label="Mises à l’abri acceptées" value={log.abriAcceptees} onChange={n => setLog({ ...log, abriAcceptees: n })} />
          <Counter label="Mises à l’abri refusées" value={log.abriRefusees} onChange={n => setLog({ ...log, abriRefusees: n })} />
          <Counter label="Appels au 115" value={log.appels115} onChange={n => setLog({ ...log, appels115: n })} />
          <Counter label="Propositions registre vulnérables" hint="le registre reste tenu à part" value={log.propositionsRegistre} onChange={n => setLog({ ...log, propositionsRegistre: n })} />
        </Section>
      )}

      {showObs && (
        <Section title="Observation générale du secteur">
          <textarea className="input" rows={3} value={obs} onChange={e => setObs(e.target.value)} placeholder="Ambiance, besoins collectifs, signaux faibles… Aucun nom ni élément identifiant." />
        </Section>
      )}

      <div className="sticky-save">
        <button className="big primary" disabled={!secteur} onClick={save}>{secteur ? 'Enregistrer la maraude' : 'Choisir un secteur'}</button>
      </div>
    </>
  )
}
