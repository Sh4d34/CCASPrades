import { createContext, useContext, useEffect, useRef, useState } from 'react'
import { useStore, User } from './data'
import Home from './screens/Home'
import MaraudeForm from './screens/MaraudeForm'
import FichesList from './screens/FichesList'
import FicheDetail from './screens/FicheDetail'
import FicheNew from './screens/FicheNew'
import Agenda from './screens/Agenda'
import Transmissions from './screens/Transmissions'
import Dashboard from './screens/Dashboard'
import Admin from './screens/Admin'
import Atelier from './screens/Atelier'

export type Route =
  | { name: 'home' } | { name: 'maraude' } | { name: 'fiches' } | { name: 'fiche'; id: string }
  | { name: 'ficheNew' } | { name: 'agenda' } | { name: 'transmissions' } | { name: 'dashboard' }
  | { name: 'admin' } | { name: 'atelier' }

interface Ctx { me: User; go: (r: Route) => void; back: () => void; lock: () => void; logout: () => void }
const AppCtx = createContext<Ctx>(null as unknown as Ctx)
export const useApp = () => useContext(AppCtx)

const LOCK_AFTER_MS = 2 * 60 * 1000 // verrouillage automatique après 2 minutes d'inactivité
const PIN = '1234' // prototype : même PIN pour tous

export default function App() {
  const users = useStore(s => s.users)
  const [me, setMe] = useState<User | null>(null)
  const [locked, setLocked] = useState(false)
  const [stack, setStack] = useState<Route[]>([{ name: 'home' }])
  const last = useRef(Date.now())

  // détection d'inactivité
  useEffect(() => {
    if (!me) return
    const touch = () => { last.current = Date.now() }
    const evs = ['pointerdown', 'keydown', 'scroll', 'touchstart']
    evs.forEach(e => window.addEventListener(e, touch, { passive: true }))
    const t = setInterval(() => { if (Date.now() - last.current > LOCK_AFTER_MS) setLocked(true) }, 5000)
    const vis = () => { if (document.hidden) last.current = Math.min(last.current, Date.now() - LOCK_AFTER_MS + 15000) }
    document.addEventListener('visibilitychange', vis)
    return () => { evs.forEach(e => window.removeEventListener(e, touch)); clearInterval(t); document.removeEventListener('visibilitychange', vis) }
  }, [me])

  if (!me) return <Login users={users} onLogin={u => { setMe(u); setLocked(false); last.current = Date.now(); setStack([{ name: u.role === 'coordination' ? 'dashboard' : 'home' }]) }} />
  if (locked) return <PinPad title={`Bonjour ${me.prenom}`} subtitle="Application verrouillée après 2 min d’inactivité" onOk={() => { setLocked(false); last.current = Date.now() }} onCancel={() => setMe(null)} cancelLabel="Changer de compte" />

  const route = stack[stack.length - 1]
  const ctx: Ctx = {
    me,
    go: r => { setStack(s => [...s, r]); window.scrollTo(0, 0) },
    back: () => setStack(s => (s.length > 1 ? s.slice(0, -1) : s)),
    lock: () => setLocked(true),
    logout: () => setMe(null),
  }
  const tab = (r: Route) => { setStack([r]); window.scrollTo(0, 0) }
  const coord = me.role === 'coordination'

  return (
    <AppCtx.Provider value={ctx}>
      <div className="app">
        <main className="main">
          {coord ? <Dashboard /> : <Screen route={route} />}
        </main>
        {!coord && (
          <nav className="tabs">
            {([['home', '⌂', 'Accueil'], ['maraude', '＋', 'Maraude'], ['fiches', '☰', 'Fiches'], ['agenda', '◷', 'Agenda'], ['transmissions', '✉', 'Équipe']] as const).map(([n, i, l]) => (
              <button key={n} className={'tab' + (route.name === n || (n === 'fiches' && (route.name === 'fiche' || route.name === 'ficheNew')) ? ' on' : '') + (n === 'maraude' ? ' main-tab' : '')} onClick={() => tab({ name: n } as Route)}>
                <span className="tab-i">{i}</span><span>{l}</span>
              </button>
            ))}
          </nav>
        )}
      </div>
    </AppCtx.Provider>
  )
}

function Screen({ route }: { route: Route }) {
  switch (route.name) {
    case 'home': return <Home />
    case 'maraude': return <MaraudeForm />
    case 'fiches': return <FichesList />
    case 'fiche': return <FicheDetail id={route.id} />
    case 'ficheNew': return <FicheNew />
    case 'agenda': return <Agenda />
    case 'transmissions': return <Transmissions />
    case 'dashboard': return <Dashboard />
    case 'admin': return <Admin />
    case 'atelier': return <Atelier />
  }
}

function Login({ users, onLogin }: { users: User[]; onLogin: (u: User) => void }) {
  const [u, setU] = useState<User | null>(null)
  if (u) return <PinPad title={u.prenom} subtitle="Code PIN (prototype : 1234)" onOk={() => onLogin(u)} onCancel={() => setU(null)} cancelLabel="Retour" />
  return (
    <div className="login">
      <div className="login-logo">◠</div>
      <h1>Travail de rue</h1>
      <p className="muted">Prototype – données fictives, aucune donnée réelle</p>
      <div className="login-list">
        {users.map(x => (
          <button key={x.id} className="login-user" onClick={() => setU(x)}>
            <span className="av av-lg">{x.initiales}</span>
            <span><strong>{x.prenom}</strong><small>{x.role === 'coordination' ? 'Direction / coordination – statistiques seulement' : 'Éducateur·rice de rue'}</small></span>
          </button>
        ))}
      </div>
    </div>
  )
}

function PinPad({ title, subtitle, onOk, onCancel, cancelLabel }: { title: string; subtitle: string; onOk: () => void; onCancel: () => void; cancelLabel: string }) {
  const [pin, setPin] = useState('')
  const [err, setErr] = useState(false)
  const buf = useRef('') // tampon synchrone : aucune frappe perdue en saisie rapide
  const press = (d: string) => {
    if (buf.current.length >= 4) return
    const p = buf.current + d
    buf.current = p
    setPin(p); setErr(false)
    if (p.length === 4) {
      if (p === PIN) onOk()
      else { setErr(true); setTimeout(() => { buf.current = ''; setPin('') }, 300) }
    }
  }
  const erase = () => { buf.current = buf.current.slice(0, -1); setPin(buf.current) }
  return (
    <div className="login">
      <div className="login-logo">🔒</div>
      <h1>{title}</h1>
      <p className="muted">{subtitle}</p>
      <div className={'pin-dots' + (err ? ' err' : '')}>{[0, 1, 2, 3].map(i => <span key={i} className={i < pin.length ? 'on' : ''} />)}</div>
      <div className="pinpad">
        {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map(d => <button key={d} onClick={() => press(d)}>{d}</button>)}
        <button className="pin-bio" onClick={onOk} title="Simulation de la biométrie">☺︎<small>Biométrie</small></button>
        <button onClick={() => press('0')}>0</button>
        <button onClick={erase}>⌫</button>
      </div>
      <button className="link" onClick={onCancel}>{cancelLabel}</button>
    </div>
  )
}
