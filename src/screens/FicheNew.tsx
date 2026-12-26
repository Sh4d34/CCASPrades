import { useState } from 'react'
import { useApp } from '../App'
import { actifs, EVOLUTIONS, Fiche, LIEUX_VIE, MENAGES, setState, today, TRANCHES, uid, useStore } from '../data'
import { Chips, Header, MultiChips, Section } from '../ui'

export type FicheDraft = Omit<Fiche, 'id' | 'createdAt' | 'createdBy'>

/** Champs d'une fiche, partagés entre création et modification */
export function FicheFields({ v, set, full }: { v: FicheDraft; set: (v: FicheDraft) => void; full?: boolean }) {
  const s = useStore(x => x)
  const [more, setMore] = useState(!!full)
  const educs = s.users.filter(u => u.role === 'educateur')
  return (
    <>
      <Section title="Identifiant pseudonymisé">
        <input className="input" value={v.pseudo} onChange={e => set({ ...v, pseudo: e.target.value })} placeholder="Pseudonyme, prénom d’usage ou trigramme" autoFocus={!full} />
        <p className="muted small">Jamais de nom ou prénom légal.</p>
        <Chips options={TRANCHES} value={v.tranche} onChange={t => set({ ...v, tranche: t })} small />
      </Section>
      <Section title="Lieu de rencontre">
        <Chips options={actifs(s, 'secteurs')} value={v.secteur} onChange={x => set({ ...v, secteur: x })} small />
        <input className="input" value={v.repere} onChange={e => set({ ...v, repere: e.target.value })} placeholder="Repère (ex. banc de la fontaine) – pas d’adresse" />
      </Section>
      <Section title="Comment la personne a été rencontrée">
        <Chips options={actifs(s, 'accroches')} value={v.accroche} onChange={x => set({ ...v, accroche: x })} small />
      </Section>
      <Section title="Qui l’a orientée">
        <Chips options={actifs(s, 'orienteurs')} value={v.orienteur} onChange={x => set({ ...v, orienteur: x })} small />
      </Section>
      <Section title="Difficultés">
        <MultiChips options={actifs(s, 'difficultes')} values={v.difficultes} onChange={d => set({ ...v, difficultes: d })} />
      </Section>
      {!more && <button className="tog" onClick={() => setMore(true)}>＋ Situation, référent (facultatif)</button>}
      {more && (
        <>
          <Section title="Composition du ménage">
            <Chips options={MENAGES} value={v.menage as (typeof MENAGES)[number]} onChange={x => set({ ...v, menage: x })} small />
            <Chips options={['Sans animal', 'Avec animal de compagnie'] as const} value={v.animal ? 'Avec animal de compagnie' : 'Sans animal'} onChange={x => set({ ...v, animal: x !== 'Sans animal' })} small />
          </Section>
          <Section title="Lieu de vie observé">
            <Chips options={LIEUX_VIE} value={v.lieuVie as (typeof LIEUX_VIE)[number]} onChange={x => set({ ...v, lieuVie: x })} small />
          </Section>
          <Section title="Évolution de la situation">
            <Chips options={EVOLUTIONS} value={v.evolution} onChange={x => set({ ...v, evolution: x })} small />
          </Section>
          <Section title="Référent principal (la fiche reste lisible par toute l’équipe)">
            <Chips options={['Aucun', ...educs.map(u => u.prenom)]} value={v.referent ? educs.find(u => u.id === v.referent)?.prenom : 'Aucun'}
              onChange={x => set({ ...v, referent: educs.find(u => u.prenom === x)?.id })} small />
          </Section>
        </>
      )}
    </>
  )
}

export default function FicheNew() {
  const { me, go, back } = useApp()
  const s = useStore(x => x)
  const [v, setV] = useState<FicheDraft>({
    pseudo: '', tranche: '18-25', secteur: actifs(s, 'secteurs')[0], repere: '', accroche: 'Maraude',
    orienteur: 'Rencontre directe', difficultes: [], menage: 'Seul·e', animal: false, lieuVie: 'Inconnu', evolution: 'Stable',
  })
  const ok = v.pseudo.trim().length > 0
  const save = () => {
    const id = uid()
    setState(st => ({
      ...st,
      fiches: [{ ...v, pseudo: v.pseudo.trim(), id, createdAt: today(), createdBy: me.id }, ...st.fiches],
      passages: [{ id: uid(), ficheId: id, date: today(), auteur: me.id }, ...st.passages],
    }))
    back()
    go({ name: 'fiche', id })
  }
  return (
    <>
      <Header title="Nouvelle fiche" onBack={back} />
      <FicheFields v={v} set={setV} />
      <div className="sticky-save">
        <button className="big primary" disabled={!ok} onClick={save}>{ok ? 'Créer la fiche' : 'Saisir un pseudonyme'}</button>
      </div>
    </>
  )
}
