import { useCallback, useEffect, useRef, useState } from 'react'
import Icon from '../src/ui/icons'
import { toggleTheme, useDark } from '../src/motion/theme'
import { api, call, messageOf, onSignedOut } from './api'
import Articles from './Articles'
import Login from './Login'
import Profile from './Profile'
import Projects from './Projects'
import Requests from './Requests'
import Reviews from './Reviews'
import Sections, { isSection } from './Sections'
import { useRoute, type Route } from './route'
import { Notice } from './ui'

type Session = 'loading' | 'out' | 'in' | { error: string }

export default function App() {
  const [session, setSession] = useState<Session>('loading')
  const { section, id } = useRoute()

  const check = useCallback(async () => {
    try {
      const { connected } = await call(api.session.$get())
      setSession(connected ? 'in' : 'out')
    } catch (e) {
      setSession({ error: messageOf(e) })
    }
  }, [])
  useEffect(() => void check(), [check])
  useEffect(() => onSignedOut(() => setSession('out')), [])

  if (session === 'loading') return null
  if (session === 'out') return <Login onDone={() => setSession('in')} />
  if (session !== 'in')
    return (
      <main className="grid min-h-screen place-items-center px-5">
        <Notice title={session.error} action="Réessayer" onAction={check} />
      </main>
    )
  return (
    <>
      <Bar section={section} onLogout={() => setSession('out')} />
      {section === 'projets' ? <Projects openId={id} /> : section === 'avis' ? <Reviews openId={id} /> : section === 'articles' ? <Articles openId={id} /> : section === 'profil' ? <Profile /> : isSection(section) ? <Sections section={section} /> : <Requests openId={id} />}
    </>
  )
}

const round = 'grid h-10 w-10 shrink-0 place-items-center rounded-full text-white/75 transition-colors duration-200 hover:bg-white/10 hover:text-white'

const TABS: { id: Route['section']; label: string }[] = [
  { id: 'demandes', label: 'Demandes' },
  { id: 'projets', label: 'Projets' },
  { id: 'avis', label: 'Avis' },
  { id: 'articles', label: 'Articles' },
  { id: 'services', label: 'Savoir-faire' }, // et, dans le même écran, le parcours et les outils
  { id: 'profil', label: 'Profil' },
]

/* Les sections de l'espace privé : dans la barre sur ordinateur, dessous sur téléphone. */
function Tabs({ section, className }: { section: Route['section']; className: string }) {
  const open = isSection(section) ? 'services' : section
  // Sur un petit écran la rangée défile : l'onglet ouvert reste visible.
  const nav = useRef<HTMLElement>(null)
  useEffect(() => {
    const tab = nav.current?.querySelector<HTMLElement>('[aria-current]')
    if (tab) nav.current!.scrollLeft = tab.offsetLeft - (nav.current!.clientWidth - tab.offsetWidth) / 2
  }, [open])
  return (
    <nav ref={nav} aria-label="Sections" className={`relative ${className}`}>
      <ul className="flex w-max gap-1">
        {TABS.map((t) => (
          <li key={t.id}>
            <a
              href={`#${t.id}`}
              aria-current={open === t.id ? 'page' : undefined}
              className={`flex h-10 items-center whitespace-nowrap rounded-full px-3 text-sm transition-colors duration-200 min-[360px]:px-4 ${open === t.id ? 'bg-white/[0.12] text-white' : 'text-white/65 hover:text-white'}`}
            >
              {t.label}
            </a>
          </li>
        ))}
      </ul>
    </nav>
  )
}

function Bar({ section, onLogout }: { section: Route['section']; onLogout: () => void }) {
  const dark = useDark()
  const [error, setError] = useState('')
  const logout = async () => {
    try {
      await call(api.session.$delete())
      onLogout()
    } catch (e) {
      setError(messageOf(e)) // rester connecté sans le dire serait trompeur
    }
  }
  return (
    <header className="z-20 px-3 pt-3 lg:sticky lg:top-0">
      <div className="mx-auto max-w-[1240px] rounded-[28px] bg-night text-white shadow-window">
      <div className="flex h-14 items-center pl-4 pr-2 min-[360px]:gap-1 min-[360px]:pl-5">
        <span className="text-[17px] font-semibold tracking-[-0.02em]">
          HK<span className="text-[#5BB0EA]">_</span>
        </span>
        <Tabs section={section} className="ml-5 hidden lg:block" />
        <span role="status" className="ml-3 min-w-0 truncate text-sm text-white/65">{error}</span>
        <a href="/" className={`${round} ml-auto`} aria-label="Voir le site" title="Voir le site">
          <Icon name="out" />
        </a>
        <button type="button" onClick={(e) => toggleTheme(e.currentTarget)} className={round} aria-label={dark ? 'Passer au thème clair' : 'Passer au thème sombre'}>
          <Icon name={dark ? 'sun' : 'moon'} />
        </button>
        <button type="button" onClick={logout} className="flex h-10 shrink-0 items-center whitespace-nowrap rounded-full bg-white px-4 text-sm font-medium leading-none text-coal transition-colors duration-200 hover:bg-white/85">
          Se déconnecter
        </button>
      </div>
      <Tabs section={section} className="no-scrollbar overflow-x-auto px-2 pb-2 lg:hidden" />
      </div>
    </header>
  )
}
