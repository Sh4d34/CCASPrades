import { useEffect, useState } from 'react'
import { useApp } from '../App'
import { frDate, frTime, setState, TypeTransmission, TYPES_TRANSMISSION, uid, useStore, userInit, userName } from '../data'
import { Avatar, Chips, Header, MultiChips, Section, Sheet } from '../ui'

const FILTRES = ['Tout', ...TYPES_TRANSMISSION, 'Résolues'] as const

export default function Transmissions() {
  const { me, go } = useApp()
  const s = useStore(x => x)
  const [f, setF] = useState<(typeof FILTRES)[number]>('Tout')
  const [sheet, setSheet] = useState(false)

  // à l'ouverture du fil, les mentions sont marquées comme lues
  useEffect(() => {
    setState(st => ({ ...st, transmissions: st.transmissions.map(t => (t.mentions.includes(me.id) && !t.luPar.includes(me.id) ? { ...t, luPar: [...t.luPar, me.id] } : t)) }))
  }, [me.id])

  const rows = s.transmissions
    .filter(t => (f === 'Résolues' ? t.resolue : !t.resolue && (f === 'Tout' || t.type === f)))
    .sort((a, b) => b.date.localeCompare(a.date))

  return (
    <>
      <Header title="Transmissions" right={<button className="link" onClick={() => setSheet(true)}>＋ Écrire</button>} />
      <div className="pad"><Chips options={FILTRES} value={f} onChange={setF} small /></div>
      <div className="list">
        {rows.length === 0 && <p className="muted pad">Rien ici.</p>}
        {rows.map(t => {
          const fi = s.fiches.find(x => x.id === t.ficheId)
          return (
            <div key={t.id} className={'tr' + (t.type === 'Point de vigilance' ? ' vig' : t.type === 'Passation de relais' ? ' relais' : '')}>
              <div className="tr-h">
                <span className="pill">{t.type}</span>
                <small className="muted">{frDate(t.date)} {frTime(t.date)}</small>
                <Avatar text={userInit(s, t.auteur)} title={userName(s, t.auteur)} />
              </div>
              <p>{t.texte}</p>
              <div className="tr-f">
                {fi && <button className="link" onClick={() => go({ name: 'fiche', id: fi.id })}>Fiche : {fi.pseudo}</button>}
                {t.mentions.length > 0 && <span className="muted small">Pour {t.mentions.map(m => '@' + userName(s, m)).join(', ')}</span>}
                <button className="link" onClick={() => setState(st => ({ ...st, transmissions: st.transmissions.map(x => (x.id === t.id ? { ...x, resolue: !x.resolue } : x)) }))}>{t.resolue ? 'Rouvrir' : 'Marquer traité'}</button>
              </div>
            </div>
          )
        })}
      </div>
      {sheet && <Compose onClose={() => setSheet(false)} />}
    </>
  )
}

function Compose({ onClose }: { onClose: () => void }) {
  const { me } = useApp()
  const s = useStore(x => x)
  const [type, setType] = useState<TypeTransmission>('Point de vigilance')
  const [texte, setTexte] = useState('')
  const [q, setQ] = useState('')
  const [fid, setFid] = useState<string>()
  const [mentions, setMentions] = useState<string[]>([])
  const collegues = s.users.filter(u => u.role === 'educateur' && u.id !== me.id)
  const fichesQ = q ? s.fiches.filter(f => f.pseudo.toLowerCase().includes(q.toLowerCase())).slice(0, 6) : []
  return (
    <Sheet title="Nouvelle transmission" onClose={onClose}>
      <Chips options={TYPES_TRANSMISSION} value={type} onChange={setType} small />
      <textarea className="input" rows={3} autoFocus value={texte} onChange={e => setTexte(e.target.value)} placeholder="Message court pour l’équipe" />
      <Section title="Fiche concernée (facultatif)">
        <input className="input" placeholder="Pseudonyme…" value={q} onChange={e => { setQ(e.target.value); setFid(undefined) }} />
        {fichesQ.length > 0 && <Chips options={fichesQ.map(f => f.pseudo)} value={s.fiches.find(f => f.id === fid)?.pseudo} onChange={p => setFid(s.fiches.find(f => f.pseudo === p)?.id)} small />}
      </Section>
      <Section title="Mentionner">
        <MultiChips options={collegues.map(u => u.id)} labels={Object.fromEntries(collegues.map(u => [u.id, '@' + u.prenom]))} values={mentions} onChange={setMentions} />
      </Section>
      <button className="big primary" disabled={!texte.trim()} onClick={() => {
        setState(st => ({ ...st, transmissions: [{ id: uid(), type, texte: texte.trim(), ficheId: fid, auteur: me.id, date: new Date().toISOString(), mentions, luPar: [me.id] }, ...st.transmissions] }))
        onClose()
      }}>Envoyer à l’équipe</button>
    </Sheet>
  )
}
