import { useState } from 'react'
import { useApp } from '../App'
import {
  actifs, addDays, daysBetween, dernierContact, EVOLUTIONS, frDate, frTime, Orientation, setState, StatutOrientation,
  today, uid, useStore, userInit, userName,
} from '../data'
import { Avatar, Chips, Header, Section, Sheet } from '../ui'
import { FicheDraft, FicheFields } from './FicheNew'
import { RdvSheet } from './Agenda'

const MOTIFS_ECHEC = ['Refus de la personne', 'Délai trop long', 'Critères non remplis', 'Perdu de vue', 'Autre']

export default function FicheDetail({ id }: { id: string }) {
  const { me, back } = useApp()
  const s = useStore(x => x)
  const f = s.fiches.find(x => x.id === id)
  const [sheet, setSheet] = useState<null | 'note' | 'orientation' | 'edit' | 'rdv' | 'passerelle'>(null)
  const [toast, setToast] = useState('')
  if (!f) return <><Header title="Fiche introuvable" onBack={back} /></>

  const last = dernierContact(s, id)
  const jours = daysBetween(last, today())
  const purge = addDays(new Date(last + 'T12:00'), 730)
  const flash = (t: string) => { setToast(t); setTimeout(() => setToast(''), 1800) }

  const addPassage = () => {
    if (s.passages.some(p => p.ficheId === id && p.date === today() && p.auteur === me.id)) return flash('Passage déjà noté aujourd’hui')
    setState(st => ({ ...st, passages: [{ id: uid(), ficheId: id, date: today(), auteur: me.id }, ...st.passages] }))
    flash('Passage du jour enregistré')
  }
  const setOrientation = (o: Orientation, patch: Partial<Orientation>) =>
    setState(st => ({ ...st, orientations: st.orientations.map(x => (x.id === o.id ? { ...x, ...patch } : x)) }))

  // fil chronologique : passages, notes, orientations et RDV fusionnés
  type Item = { k: string; date: string; auteur: string; icon: string; text: string; sub?: string }
  const items: Item[] = [
    ...s.passages.filter(p => p.ficheId === id).map(p => ({ k: p.id, date: p.date, auteur: p.auteur, icon: '•', text: 'Passage / rencontre' })),
    ...s.notes.filter(n => n.ficheId === id).map(n => ({ k: n.id, date: n.date, auteur: n.auteur, icon: n.type === 'passerelle' ? '⇄' : '✎', text: n.texte, sub: n.type === 'passerelle' ? 'Passerelle Millésime' : undefined })),
    ...s.orientations.filter(o => o.ficheId === id).map(o => ({ k: o.id, date: o.date, auteur: o.auteur, icon: '→', text: `Orientation ${o.partenaire}`, sub: o.statut + (o.motifEchec ? ` (${o.motifEchec})` : '') })),
    ...s.rdvs.filter(r => r.ficheId === id).map(r => ({ k: r.id, date: r.debut, auteur: r.auteur, icon: '◷', text: `RDV ${r.motif}`, sub: `${r.lieu} · ${frTime(r.debut)} · ${r.statut}` })),
  ].sort((a, b) => b.date.localeCompare(a.date))

  const orients = s.orientations.filter(o => o.ficheId === id)

  return (
    <>
      <Header title={f.pseudo} onBack={back} right={<button className="link" onClick={() => setSheet('edit')}>Modifier</button>} />

      {/* Bandeau de synthèse : l'essentiel sans scroller */}
      <div className="banner">
        <div className="banner-top">
          <div>
            <div className="banner-name">{f.pseudo} <span className="pill">{f.tranche}</span></div>
            <div className="muted small">{f.secteur} · {f.repere || 'repère non renseigné'}</div>
          </div>
          <span className={'pill pill-lg' + (jours >= s.seuilPerdusDeVue ? ' alert' : jours <= 7 ? ' ok' : '')}>{jours === 0 ? 'Vu auj.' : `Vu il y a ${jours} j`}</span>
        </div>
        <div className="banner-grid">
          <span><small>Rencontre</small>{f.accroche}</span>
          <span><small>Orienté·e par</small>{f.orienteur}</span>
          <span><small>Situation</small>{f.menage}{f.animal ? ' + animal' : ''} · {f.lieuVie}</span>
          <span><small>Référent</small>{f.referent ? userName(s, f.referent) : 'Aucun'}</span>
        </div>
        <div className="tags">{f.difficultes.length ? f.difficultes.map(d => <span key={d} className="tag">{d}</span>) : <span className="muted small">Aucune difficulté cochée</span>}</div>
      </div>

      <div className="quick">
        <button onClick={addPassage}><span>✓</span>Vu aujourd’hui</button>
        <button onClick={() => setSheet('note')}><span>✎</span>Note</button>
        <button onClick={() => setSheet('orientation')}><span>→</span>Orientation</button>
        <button onClick={() => setSheet('rdv')}><span>◷</span>RDV</button>
        <button onClick={() => setSheet('passerelle')}><span>⇄</span>Millésime</button>
      </div>

      <Section title="Évolution">
        <Chips options={EVOLUTIONS} value={f.evolution} small onChange={e => setState(st => ({ ...st, fiches: st.fiches.map(x => (x.id === id ? { ...x, evolution: e } : x)) }))} />
      </Section>

      {orients.length > 0 && (
        <Section title="Orientations en cours">
          {orients.map(o => (
            <div key={o.id} className="orient">
              <div className="orient-h"><b>{o.partenaire}</b>{o.bascule && <span className="pill">Bascule CCAS / droit commun</span>}</div>
              <div className="steps">
                {(['Proposée', 'Acceptée', 'Aboutie'] as StatutOrientation[]).map((st, i) => {
                  const idx = ['Proposée', 'Acceptée', 'Aboutie'].indexOf(o.statut)
                  return <button key={st} className={'step' + (o.statut !== 'Échec' && i <= idx ? ' on' : '')} onClick={() => setOrientation(o, { statut: st, motifEchec: undefined })}>{st}</button>
                })}
                <button className={'step fail' + (o.statut === 'Échec' ? ' on' : '')} onClick={() => setOrientation(o, { statut: 'Échec', motifEchec: o.motifEchec ?? MOTIFS_ECHEC[0] })}>Échec</button>
              </div>
              {o.statut === 'Échec' && <Chips options={MOTIFS_ECHEC} value={o.motifEchec} small onChange={m => setOrientation(o, { motifEchec: m })} />}
            </div>
          ))}
        </Section>
      )}

      <Section title="Fil de suivi">
        <div className="timeline">
          {items.map(it => (
            <div key={it.k} className="tl">
              <span className="tl-i">{it.icon}</span>
              <div className="tl-b">
                <div className="tl-t">{it.text}</div>
                {it.sub && <div className="muted small">{it.sub}</div>}
              </div>
              <div className="tl-m"><small>{frDate(it.date)}</small><Avatar text={userInit(s, it.auteur)} title={userName(s, it.auteur)} /></div>
            </div>
          ))}
        </div>
      </Section>

      <p className="muted small center pad">Purge automatique prévue le {purge.toLocaleDateString('fr-FR')} (2 ans après le dernier contact), avec alerte à l’équipe 30 jours avant.</p>

      {toast && <div className="toast">{toast}</div>}

      {sheet === 'note' && <NoteSheet onClose={() => setSheet(null)} onSave={texte => {
        setState(st => ({ ...st, notes: [{ id: uid(), ficheId: id, date: new Date().toISOString(), auteur: me.id, type: 'note', texte }, ...st.notes] }))
        setSheet(null); flash('Note ajoutée')
      }} />}
      {sheet === 'passerelle' && (
        <Sheet title="Passerelle vers Millésime" onClose={() => setSheet(null)}>
          <p>La personne a été orientée vers l’accueil administratif du CCAS, <strong>avec son accord</strong>.</p>
          <p className="muted small">Simple indicateur : aucune donnée n’est transmise à Millésime.</p>
          <button className="big primary" onClick={() => {
            setState(st => ({ ...st, notes: [{ id: uid(), ficheId: id, date: new Date().toISOString(), auteur: me.id, type: 'passerelle', texte: 'Passerelle vers Millésime effectuée (avec accord de la personne).' }, ...st.notes] }))
            setSheet(null); flash('Passerelle enregistrée')
          }}>Confirmer la passerelle</button>
        </Sheet>
      )}
      {sheet === 'orientation' && <OrientationSheet onClose={() => setSheet(null)} onSave={(partenaire, bascule) => {
        setState(st => ({ ...st, orientations: [{ id: uid(), ficheId: id, partenaire, statut: 'Proposée', bascule, date: today(), auteur: me.id }, ...st.orientations] }))
        setSheet(null); flash('Orientation proposée')
      }} />}
      {sheet === 'rdv' && <RdvSheet ficheId={id} onClose={() => setSheet(null)} />}
      {sheet === 'edit' && <EditSheet id={id} onClose={() => setSheet(null)} />}
    </>
  )
}

function NoteSheet({ onClose, onSave }: { onClose: () => void; onSave: (t: string) => void }) {
  const [t, setT] = useState('')
  const rapides = ['RAS, échange cordial', 'À revoir rapidement', 'Démarche en cours', 'A refusé la proposition']
  return (
    <Sheet title="Note de suivi" onClose={onClose}>
      <div className="chips small">{rapides.map(r => <button key={r} className="chip" onClick={() => setT(t ? `${t} ${r}.` : `${r}.`)}>{r}</button>)}</div>
      <textarea className="input" rows={3} autoFocus value={t} onChange={e => setT(e.target.value)} placeholder="Note courte. Aucune information médicale détaillée." />
      <p className="muted small">Signée et horodatée automatiquement.</p>
      <button className="big primary" disabled={!t.trim()} onClick={() => onSave(t.trim())}>Ajouter la note</button>
    </Sheet>
  )
}

function OrientationSheet({ onClose, onSave }: { onClose: () => void; onSave: (p: string, bascule: boolean) => void }) {
  const s = useStore(x => x)
  const [p, setP] = useState<string>()
  const [b, setB] = useState(false)
  return (
    <Sheet title="Nouvelle orientation" onClose={onClose}>
      <Chips options={actifs(s, 'partenaires')} value={p} onChange={setP} small />
      <Chips options={['Partenaire', 'Bascule CCAS / droit commun'] as const} value={b ? 'Bascule CCAS / droit commun' : 'Partenaire'} onChange={v => setB(v !== 'Partenaire')} small />
      <p className="muted small">Suivi en boucle fermée : proposée → acceptée → aboutie, ou échec avec motif.</p>
      <button className="big primary" disabled={!p} onClick={() => p && onSave(p, b)}>Proposer l’orientation</button>
    </Sheet>
  )
}

function EditSheet({ id, onClose }: { id: string; onClose: () => void }) {
  const s = useStore(x => x)
  const f = s.fiches.find(x => x.id === id)!
  const [v, setV] = useState<FicheDraft>(f)
  return (
    <Sheet title="Modifier la fiche" onClose={onClose}>
      <FicheFields v={v} set={setV} full />
      <button className="big primary" disabled={!v.pseudo.trim()} onClick={() => { setState(st => ({ ...st, fiches: st.fiches.map(x => (x.id === id ? { ...x, ...v } : x)) })); onClose() }}>Enregistrer</button>
    </Sheet>
  )
}
