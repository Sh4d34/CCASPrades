// Modèle de données du prototype : fausses données, stockées dans le navigateur (localStorage).
// Aucun chiffrement ni serveur à ce stade : c'est l'objet de la phase 2.

import { useSyncExternalStore } from 'react'

export type Role = 'educateur' | 'coordination'
export interface User { id: string; prenom: string; initiales: string; role: Role }

export type Creneau = 'Matin' | 'Après-midi' | 'Fin de journée' | 'Soirée'
export const CRENEAUX: Creneau[] = ['Matin', 'Après-midi', 'Fin de journée', 'Soirée']
export const TRANCHES = ['11-17', '18-25', '26-69', '70+', 'Famille'] as const
export type Tranche = (typeof TRANCHES)[number]
export const EVOLUTIONS = ['Dégradée', 'Stable', 'Améliorée'] as const
export type Evolution = (typeof EVOLUTIONS)[number]
export const MENAGES = ['Seul·e', 'En couple', 'Avec enfant(s)', 'En groupe'] as const
export const LIEUX_VIE = ['Rue', 'Squat / abri de fortune', 'Hébergement d’urgence', 'Chez un tiers', 'Logement', 'Véhicule', 'Inconnu'] as const

export interface Lists {
  secteurs: string[]
  accroches: string[]
  orienteurs: string[]
  difficultes: string[]
  partenaires: string[]
  lieuxRdv: string[]
  motifsRdv: string[]
  dotations: string[]
  inactifs: string[] // valeurs désactivées (jamais supprimées, pour garder les statistiques justes)
}

export interface Maraude {
  id: string
  date: string // AAAA-MM-JJ
  creneau: Creneau
  dureeMin: number
  terrain: boolean // présence sociale sur le terrain, ou temps hors terrain (partenaires, réunions)
  educateurs: string[]
  secteur: string
  personnes: number
  nouveaux: number
  enquetes: number
  veille: number
  enLigne: number // contacts en ligne convertis en rencontre physique
  dotations: Record<string, number>
  abriAcceptees: number
  abriRefusees: number
  appels115: number
  propositionsRegistre: number
  observation: string
  auteur: string
  createdAt: string
}

export interface Fiche {
  id: string
  pseudo: string
  tranche: Tranche
  secteur: string
  repere: string
  accroche: string
  orienteur: string
  difficultes: string[]
  menage: string
  animal: boolean
  lieuVie: string
  evolution: Evolution
  referent?: string
  createdAt: string
  createdBy: string
}

export interface Passage { id: string; ficheId: string; date: string; auteur: string }
export interface Note { id: string; ficheId: string; date: string; auteur: string; type: 'note' | 'passerelle'; texte: string }
export type StatutOrientation = 'Proposée' | 'Acceptée' | 'Aboutie' | 'Échec'
export interface Orientation {
  id: string; ficheId: string; partenaire: string; statut: StatutOrientation
  motifEchec?: string; bascule: boolean; date: string; auteur: string
}
export type StatutRdv = 'Prévu' | 'Honoré' | 'Reporté' | 'Non venu'
export const STATUTS_RDV: StatutRdv[] = ['Prévu', 'Honoré', 'Reporté', 'Non venu']
export interface Rdv {
  id: string; ficheId?: string; debut: string; dureeMin: number; lieu: string; secteur?: string
  motif: string; educateurs: string[]; statut: StatutRdv; auteur: string
}
export type TypeTransmission = 'Point de vigilance' | 'À aborder en réunion' | 'Passation de relais' | 'Perdu de vue'
export const TYPES_TRANSMISSION: TypeTransmission[] = ['Point de vigilance', 'À aborder en réunion', 'Passation de relais']
export interface Transmission {
  id: string; type: TypeTransmission; ficheId?: string; texte: string; auteur: string
  date: string; mentions: string[]; luPar: string[]; resolue?: boolean
}

export interface Atelier { blocs: Record<string, boolean>; notes: string }

export interface State {
  users: User[]
  lists: Lists
  maraudes: Maraude[]
  fiches: Fiche[]
  passages: Passage[]
  notes: Note[]
  orientations: Orientation[]
  rdvs: Rdv[]
  transmissions: Transmission[]
  seuilPerdusDeVue: number
  atelier: Atelier
}

// ---------- utilitaires ----------
export const uid = () => Math.random().toString(36).slice(2, 10)
export const today = () => isoDay(new Date())
export function isoDay(d: Date) {
  const z = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${z(d.getMonth() + 1)}-${z(d.getDate())}`
}
export function addDays(d: Date, n: number) { const c = new Date(d); c.setDate(c.getDate() + n); return c }
export function daysBetween(a: string, b: string) {
  return Math.round((Date.parse(b.slice(0, 10)) - Date.parse(a.slice(0, 10))) / 864e5)
}
export function frDate(iso: string, opts: Intl.DateTimeFormatOptions = { weekday: 'short', day: 'numeric', month: 'short' }) {
  return new Date(iso.length === 10 ? iso + 'T12:00' : iso).toLocaleDateString('fr-FR', opts)
}
export function frTime(iso: string) {
  return new Date(iso).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })
}

// ---------- jeu de données fictif ----------
function seededRandom(seed: number) {
  return () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646 }
}

function seed(): State {
  const r = seededRandom(42)
  const pick = <T,>(a: readonly T[]) => a[Math.floor(r() * a.length)]
  const users: User[] = [
    { id: 'u1', prenom: 'Samia', initiales: 'SB', role: 'educateur' },
    { id: 'u2', prenom: 'Karim', initiales: 'KD', role: 'educateur' },
    { id: 'u3', prenom: 'Léa', initiales: 'LM', role: 'educateur' },
    { id: 'u4', prenom: 'Tom', initiales: 'TA', role: 'educateur' },
    { id: 'c1', prenom: 'Direction', initiales: 'DIR', role: 'coordination' },
  ]
  const edus = users.filter(u => u.role === 'educateur').map(u => u.id)
  const lists: Lists = {
    secteurs: ['Centre-ville / Place de la République', 'Quartier HLM', 'Plaine Saint-Martin', 'Abords établissements scolaires', 'Permanence mobile'],
    accroches: ['Aller-vers spontané', 'Maraude', 'Permanence extérieure', 'Atelier / Événement', 'Demande spontanée', 'Visite à domicile'],
    orienteurs: ['Rencontre directe', 'Pair / Ami', 'Famille', 'Établissement scolaire', 'Police Municipale', 'France Services', 'Bailleur', 'Infirmier de rue', 'Association partenaire'],
    difficultes: ['Accès aux droits / Domiciliation', 'Logement / Hébergement', 'Alimentation / Hygiène', 'Orientation santé', 'Isolement', 'Scolarité / Insertion', 'Conflit / Médiation'],
    partenaires: ['Accueil CCAS', 'France Services', 'CMP / Infirmier de rue', 'SIAO / 115', 'Mission locale', 'Restos du Cœur', 'CSAPA', 'Bailleur social'],
    lieuxRdv: ['CCAS', 'Extérieur / Quartier', 'Partenaire', 'Visite à domicile'],
    motifsRdv: ['Accompagnement administratif', 'Point de situation', 'Accompagnement physique partenaire', 'Domiciliation', 'Démarche logement'],
    dotations: ['Kit hygiène', 'Repas / colis', 'Couverture / duvet', 'Vêtements'],
    inactifs: [],
  }
  const now = new Date()
  const pseudos = ['Le Grand Max', 'Mamie Rose', 'Djo', 'Lulu', 'Tonton', 'Inès B.', 'Le Rasta', 'Fifi', 'Marco du parc', 'Yanis', 'Kenza', 'La dame au chien', 'Ptit Louis', 'Sam', 'Hugo L.', 'Nadia', 'Le Breton', 'Momo', 'Jojo', 'Cerise', 'Bilal', 'Chris', 'Tata Zoé', 'Le Prof', 'Rayan', 'Lili', 'Abdou', 'Vieux Paul', 'Sofiane', 'Manon']
  const reperes = ['Banc fontaine', 'Sous le préau', 'Arrêt de bus ligne 2', 'Devant la supérette', 'Square des tilleuls', 'Parking du gymnase', 'Hall bât. C', 'Sortie du collège']

  const fiches: Fiche[] = []
  const passages: Passage[] = []
  const notes: Note[] = []
  const orientations: Orientation[] = []
  pseudos.forEach((pseudo, i) => {
    const created = addDays(now, -Math.floor(r() * 300) - 5)
    const tranche = pick(TRANCHES)
    const nbDiff = 1 + Math.floor(r() * 3)
    const diffs = Array.from(new Set(Array.from({ length: nbDiff }, () => pick(lists.difficultes))))
    const f: Fiche = {
      id: 'f' + i, pseudo, tranche, secteur: pick(lists.secteurs), repere: pick(reperes),
      accroche: pick(lists.accroches), orienteur: pick(lists.orienteurs), difficultes: diffs,
      menage: tranche === 'Famille' ? 'Avec enfant(s)' : pick(MENAGES), animal: r() < 0.2,
      lieuVie: tranche === '11-17' ? 'Logement' : pick(LIEUX_VIE), evolution: pick(EVOLUTIONS),
      referent: r() < 0.7 ? pick(edus) : undefined, createdAt: isoDay(created), createdBy: pick(edus),
    }
    fiches.push(f)
    // passages : les derniers ont lieu entre aujourd'hui et ~120 jours (pour faire apparaître des « perdus de vue »)
    const lastAgo = Math.floor(r() * r() * 130)
    const n = 1 + Math.floor(r() * 6)
    for (let k = 0; k < n; k++) {
      const d = addDays(now, -lastAgo - k * (5 + Math.floor(r() * 20)))
      if (d < created) break
      passages.push({ id: uid(), ficheId: f.id, date: isoDay(d), auteur: pick(edus) })
    }
    if (r() < 0.8) notes.push({ id: uid(), ficheId: f.id, date: isoDay(addDays(now, -lastAgo)) + 'T17:20', auteur: pick(edus), type: 'note', texte: pick(['Échange calme, demande des nouvelles de sa sœur.', 'A récupéré son courrier, à accompagner pour la CSS.', 'Plus fatigué que d’habitude, à revoir rapidement.', 'Ok pour venir au CCAS mardi.', 'Pas vu depuis une semaine selon les commerçants.', 'A trouvé une place en foyer pour 3 nuits.']) })
    if (r() < 0.5) {
      const statut = pick<StatutOrientation>(['Proposée', 'Acceptée', 'Aboutie', 'Aboutie', 'Échec'])
      orientations.push({ id: uid(), ficheId: f.id, partenaire: pick(lists.partenaires), statut, motifEchec: statut === 'Échec' ? pick(['Refus de la personne', 'Délai trop long', 'Critères non remplis']) : undefined, bascule: r() < 0.3, date: isoDay(addDays(now, -lastAgo - 2)), auteur: pick(edus) })
    }
    if (r() < 0.15) notes.push({ id: uid(), ficheId: f.id, date: isoDay(addDays(now, -lastAgo)) + 'T11:00', auteur: pick(edus), type: 'passerelle', texte: 'Passerelle vers Millésime effectuée (avec accord de la personne).' })
  })

  const maraudes: Maraude[] = []
  for (let d = 0; d < 120; d++) {
    if (r() < 0.35) continue
    const date = addDays(now, -d)
    const solo = r() < 0.4
    const e1 = pick(edus)
    const e2 = pick(edus.filter(e => e !== e1))
    const personnes = Math.floor(r() * 14)
    maraudes.push({
      id: uid(), date: isoDay(date), creneau: pick(CRENEAUX), dureeMin: pick([60, 90, 120, 150, 180]),
      terrain: r() < 0.85, educateurs: solo ? [e1] : [e1, e2], secteur: pick(lists.secteurs),
      personnes, nouveaux: Math.floor(personnes * r() * 0.4), enquetes: r() < 0.2 ? 1 + Math.floor(r() * 3) : 0,
      veille: r() < 0.2 ? 1 + Math.floor(r() * 2) : 0, enLigne: r() < 0.1 ? 1 : 0,
      dotations: { 'Kit hygiène': Math.floor(r() * 4), 'Repas / colis': Math.floor(r() * 5) },
      abriAcceptees: r() < 0.1 ? 1 : 0, abriRefusees: r() < 0.1 ? 1 : 0, appels115: r() < 0.15 ? 1 : 0,
      propositionsRegistre: r() < 0.05 ? 1 : 0, observation: '', auteur: e1, createdAt: isoDay(date),
    })
  }

  const rdvs: Rdv[] = []
  for (let i = 0; i < 14; i++) {
    const day = addDays(now, Math.floor(r() * 10) - 3)
    day.setHours(9 + Math.floor(r() * 9), r() < 0.5 ? 0 : 30, 0, 0)
    const past = day < now
    rdvs.push({
      id: uid(), ficheId: pick(fiches).id, debut: day.toISOString(), dureeMin: pick([30, 45, 60]),
      lieu: pick(lists.lieuxRdv), motif: pick(lists.motifsRdv), educateurs: r() < 0.3 ? [pick(edus), pick(edus)].filter((v, k, a) => a.indexOf(v) === k) : [pick(edus)],
      statut: past ? pick<StatutRdv>(['Honoré', 'Honoré', 'Non venu', 'Reporté']) : 'Prévu', auteur: pick(edus),
    })
  }
  // au moins deux RDV aujourd'hui pour Samia (compte de démonstration)
  for (const h of [10, 15]) {
    const d = new Date(now); d.setHours(h, 0, 0, 0)
    rdvs.push({ id: uid(), ficheId: fiches[h === 10 ? 0 : 5].id, debut: d.toISOString(), dureeMin: 45, lieu: h === 10 ? 'CCAS' : 'Extérieur / Quartier', motif: h === 10 ? 'Domiciliation' : 'Point de situation', educateurs: h === 10 ? ['u1'] : ['u1', 'u2'], statut: 'Prévu', auteur: 'u2' })
  }

  const transmissions: Transmission[] = [
    { id: uid(), type: 'Point de vigilance', ficheId: 'f1', texte: 'Très amaigrie, refuse l’orientation pour l’instant. Repasser cette semaine.', auteur: 'u2', date: addDays(now, -1).toISOString(), mentions: ['u1'], luPar: ['u2'] },
    { id: uid(), type: 'Passation de relais', ficheId: 'f4', texte: 'Je suis en congé 2 semaines : Léa reprend le suivi, RDV CCAS prévu jeudi.', auteur: 'u1', date: addDays(now, -2).toISOString(), mentions: ['u3'], luPar: ['u1', 'u3'] },
    { id: uid(), type: 'À aborder en réunion', texte: 'Regroupement de jeunes en soirée derrière le gymnase depuis 10 jours : on y va en binôme ?', auteur: 'u4', date: addDays(now, -3).toISOString(), mentions: [], luPar: ['u4'] },
  ]

  return {
    users, lists, maraudes, fiches, passages, notes, orientations, rdvs, transmissions, seuilPerdusDeVue: 60,
    atelier: { blocs: {}, notes: '' },
  }
}

// ---------- store (état global + sauvegarde locale) ----------
const KEY = 'proto-travail-de-rue-v1'
let state: State = load()
const listeners = new Set<() => void>()

function load(): State {
  try {
    const raw = localStorage.getItem(KEY)
    if (raw) return JSON.parse(raw) as State
  } catch { /* données locales illisibles : on repart du jeu fictif */ }
  return seed()
}

export function getState() { return state }
export function setState(fn: (s: State) => State) {
  state = fn(state)
  localStorage.setItem(KEY, JSON.stringify(state))
  listeners.forEach(l => l())
}
export function resetData() { localStorage.removeItem(KEY); state = seed(); listeners.forEach(l => l()) }
export function useStore<T>(sel: (s: State) => T): T {
  return useSyncExternalStore(cb => { listeners.add(cb); return () => listeners.delete(cb) }, () => sel(state))
}

// ---------- dérivés ----------
export function dernierContact(s: State, ficheId: string): string {
  const f = s.fiches.find(x => x.id === ficheId)
  let last = f?.createdAt ?? '1970-01-01'
  for (const p of s.passages) if (p.ficheId === ficheId && p.date > last) last = p.date
  return last
}
export function perdusDeVue(s: State) {
  const t = today()
  return s.fiches
    .map(f => ({ fiche: f, jours: daysBetween(dernierContact(s, f.id), t) }))
    .filter(x => x.jours >= s.seuilPerdusDeVue)
    .sort((a, b) => b.jours - a.jours)
}
export function actifs(s: State, key: keyof Omit<Lists, 'inactifs'>) {
  return s.lists[key].filter(v => !s.lists.inactifs.includes(`${key}:${v}`))
}
export function userName(s: State, id?: string) { return s.users.find(u => u.id === id)?.prenom ?? '—' }
export function userInit(s: State, id?: string) { return s.users.find(u => u.id === id)?.initiales ?? '?' }
