import { useCallback, useEffect, useState } from 'react'
import Icon from '../src/ui/icons'
import { toggleTheme, useDark } from '../src/motion/theme'
import { api, call, messageOf, onSignedOut } from './api'
import Login from './Login'
import Requests from './Requests'
import { Notice } from './ui'

type Session = 'loading' | 'out' | 'in' | { error: string }

export default function App() {
  const [session, setSession] = useState<Session>('loading')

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
      <Bar onLogout={() => setSession('out')} />
      <Requests />
    </>
  )
}

const round = 'grid h-10 w-10 shrink-0 place-items-center rounded-full text-white/75 transition-colors duration-200 hover:bg-white/10 hover:text-white'

function Bar({ onLogout }: { onLogout: () => void }) {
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
    <header className="sticky top-0 z-20 px-3 pt-3">
      <div className="mx-auto flex h-14 max-w-[1240px] items-center gap-1 rounded-full bg-night pl-5 pr-2 text-white shadow-window">
        <span className="text-[17px] font-semibold tracking-[-0.02em]">
          HK<span className="text-[#5BB0EA]">_</span>
        </span>
        <span role="status" className={`ml-3 min-w-0 truncate text-sm text-white/65 ${error ? '' : 'hidden sm:block'}`}>{error || 'Espace privé'}</span>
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
    </header>
  )
}
