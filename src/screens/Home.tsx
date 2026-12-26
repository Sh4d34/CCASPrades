import { useApp } from '../App'
import { frTime, perdusDeVue, today, useStore, userInit } from '../data'
import { Avatar, Header, Section } from '../ui'

export default function Home() {
  const { me, go, lock, logout } = useApp()
  const s = useStore(x => x)
  const t = today()
  const mesRdv = s.rdvs
    .filter(r => r.debut.slice(0, 10) === t && r.educateurs.includes(me.id))
    .sort((a, b) => a.debut.localeCompare(b.debut))
  const mentions = s.transmissions.filter(x => x.mentions.includes(me.id) && !x.luPar.includes(me.id))
  const pdv = perdusDeVue(s)
  const ficheName = (id?: string) => s.fiches.find(f => f.id === id)?.pseudo ?? 'Sans fiche'

  return (
    <>
      <Header title={`Bonjour ${me.prenom}`} right={<button className="link" onClick={lock}>Verrouiller</button>} />
      <div className="big-actions">
        <button className="big primary" onClick={() => go({ name: 'maraude' })}>＋ Saisir une maraude<small>moins de 30 secondes</small></button>
        <button className="big" onClick={() => go({ name: 'ficheNew' })}>＋ Nouvelle fiche</button>
        <button className="big" onClick={() => go({ name: 'fiches' })}>Rechercher une fiche</button>
      </div>

      <Section title={`Mes RDV aujourd’hui (${mesRdv.length})`} aside={<button className="link" onClick={() => go({ name: 'agenda' })}>Agenda</button>}>
        {mesRdv.length === 0 && <p className="muted">Aucun RDV aujourd’hui.</p>}
        {mesRdv.map(r => (
          <button key={r.id} className="row" onClick={() => r.ficheId && go({ name: 'fiche', id: r.ficheId })}>
            <strong className="row-time">{frTime(r.debut)}</strong>
            <span className="row-main"><b>{ficheName(r.ficheId)}</b><small>{r.motif} · {r.lieu}</small></span>
            <span className="avs">{r.educateurs.map(e => <Avatar key={e} text={userInit(s, e)} />)}</span>
          </button>
        ))}
      </Section>

      {mentions.length > 0 && (
        <Section title={`On vous a mentionné·e (${mentions.length})`}>
          {mentions.map(m => (
            <button key={m.id} className="row warn" onClick={() => go({ name: 'transmissions' })}>
              <span className="row-main"><b>{m.type}</b><small>{m.texte}</small></span>
            </button>
          ))}
        </Section>
      )}

      <Section title={`Perdus de vue depuis ${s.seuilPerdusDeVue} j et plus (${pdv.length})`}>
        {pdv.slice(0, 5).map(({ fiche, jours }) => (
          <button key={fiche.id} className="row" onClick={() => go({ name: 'fiche', id: fiche.id })}>
            <span className="row-main"><b>{fiche.pseudo}</b><small>{fiche.secteur}</small></span>
            <span className="pill alert">{jours} j</span>
          </button>
        ))}
        {pdv.length > 5 && <button className="link" onClick={() => go({ name: 'fiches' })}>Voir les {pdv.length} fiches</button>}
      </Section>

      <div className="foot-links">
        <button className="link" onClick={() => go({ name: 'atelier' })}>Atelier : choix des indicateurs V1</button>
        <button className="link" onClick={() => go({ name: 'admin' })}>Paramètres et listes</button>
        <button className="link" onClick={logout}>Changer de compte</button>
      </div>
    </>
  )
}
