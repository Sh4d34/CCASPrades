import { useState } from 'react'
import { useApp } from '../App'
import { daysBetween, dernierContact, today, useStore, userInit } from '../data'
import { Avatar, Chips, Header } from '../ui'

const FILTRES = ['Toutes', 'Mes références', 'Perdus de vue'] as const

export default function FichesList() {
  const { me, go } = useApp()
  const s = useStore(x => x)
  const [q, setQ] = useState('')
  const [f, setF] = useState<(typeof FILTRES)[number]>('Toutes')
  const t = today()

  const rows = s.fiches
    .map(fi => ({ fi, jours: daysBetween(dernierContact(s, fi.id), t) }))
    .filter(({ fi }) => !q || (fi.pseudo + ' ' + fi.repere + ' ' + fi.secteur).toLowerCase().includes(q.toLowerCase()))
    .filter(({ fi, jours }) => f === 'Toutes' || (f === 'Mes références' ? fi.referent === me.id : jours >= s.seuilPerdusDeVue))
    .sort((a, b) => a.jours - b.jours)

  return (
    <>
      <Header title={`Fiches (${rows.length})`} right={<button className="link" onClick={() => go({ name: 'ficheNew' })}>＋ Nouvelle</button>} />
      <div className="pad">
        <input className="input search" placeholder="Pseudonyme, repère, secteur…" value={q} onChange={e => setQ(e.target.value)} />
        <Chips options={FILTRES} value={f} onChange={setF} small />
      </div>
      <div className="list">
        {rows.map(({ fi, jours }) => (
          <button key={fi.id} className="row" onClick={() => go({ name: 'fiche', id: fi.id })}>
            <span className="row-main">
              <b>{fi.pseudo} <span className="pill">{fi.tranche}</span></b>
              <small>{fi.secteur} · {fi.difficultes.length} difficulté{fi.difficultes.length > 1 ? 's' : ''}</small>
            </span>
            {fi.referent && <Avatar text={userInit(s, fi.referent)} title="Référent" />}
            <span className={'pill' + (jours >= s.seuilPerdusDeVue ? ' alert' : jours <= 7 ? ' ok' : '')}>{jours === 0 ? 'auj.' : `${jours} j`}</span>
          </button>
        ))}
      </div>
    </>
  )
}
