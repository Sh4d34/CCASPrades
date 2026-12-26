import { useState } from 'react'
import { useApp } from '../App'
import { Lists, resetData, setState, useStore } from '../data'
import { Chips, Header, Section } from '../ui'

type K = keyof Omit<Lists, 'inactifs'>
const NOMS: Record<K, string> = {
  secteurs: 'Secteurs', accroches: 'Modes d’accroche', orienteurs: 'Orienteurs', difficultes: 'Difficultés',
  partenaires: 'Partenaires', lieuxRdv: 'Lieux de RDV', motifsRdv: 'Motifs de RDV', dotations: 'Dotations',
}

export default function Admin() {
  const { back, go } = useApp()
  const s = useStore(x => x)
  const [k, setK] = useState<K>('secteurs')
  const [nv, setNv] = useState('')
  const [confirm, setConfirm] = useState(false)
  const nom = NOMS[k]
  const toggle = (v: string) => setState(st => {
    const key = `${k}:${v}`
    const inactifs = st.lists.inactifs.includes(key) ? st.lists.inactifs.filter(x => x !== key) : [...st.lists.inactifs, key]
    return { ...st, lists: { ...st.lists, inactifs } }
  })
  const add = () => {
    const v = nv.trim()
    if (!v || s.lists[k].includes(v)) return
    setState(st => ({ ...st, lists: { ...st.lists, [k]: [...st.lists[k], v] } }))
    setNv('')
  }

  return (
    <>
      <Header title="Paramètres" onBack={back} />
      <Section title="Listes paramétrables">
        <Chips options={Object.values(NOMS)} value={nom} onChange={n => setK((Object.keys(NOMS) as K[]).find(x => NOMS[x] === n)!)} small />
        <div className="admin-list">
          {s.lists[k].map(v => {
            const off = s.lists.inactifs.includes(`${k}:${v}`)
            return (
              <div key={v} className={'admin-item' + (off ? ' off' : '')}>
                <span>{v}</span>
                <button className="link" onClick={() => toggle(v)}>{off ? 'Réactiver' : 'Désactiver'}</button>
              </div>
            )
          })}
        </div>
        <div className="row-inputs">
          <input className="input" placeholder={`Ajouter : ${nom.toLowerCase()}`} value={nv} onChange={e => setNv(e.target.value)} onKeyDown={e => e.key === 'Enter' && add()} />
          <button className="big primary slim" onClick={add}>Ajouter</button>
        </div>
        <p className="muted small">Une valeur n’est jamais supprimée, seulement désactivée : les statistiques passées restent justes.</p>
      </Section>

      <Section title="Seuil d’alerte « perdus de vue »">
        <Chips options={['30 jours', '60 jours', '90 jours'] as const} value={`${s.seuilPerdusDeVue} jours` as '30 jours'} onChange={v => setState(st => ({ ...st, seuilPerdusDeVue: parseInt(v) }))} />
      </Section>

      <Section title="Statistiques">
        <button className="big" onClick={() => go({ name: 'dashboard' })}>Voir le tableau de bord de l’équipe</button>
      </Section>

      <Section title="Prototype">
        <button className={'big' + (confirm ? ' danger' : '')} onClick={() => { if (confirm) { resetData(); setConfirm(false) } else setConfirm(true) }}>
          {confirm ? 'Confirmer : effacer mes saisies et recharger les données fictives' : 'Réinitialiser les données fictives'}
        </button>
      </Section>
    </>
  )
}
