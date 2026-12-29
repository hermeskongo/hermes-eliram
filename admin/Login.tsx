import { useRef, useState, type FormEvent } from 'react'
import Button from '../src/ui/Button'
import Field from '../src/ui/Field'
import { api, call, messageOf } from './api'
import { field } from './ui'

export default function Login({ onDone }: { onDone: () => void }) {
  const [password, setPassword] = useState('')
  const [shown, setShown] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const input = useRef<HTMLInputElement>(null)

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault()
    if (busy) return
    setBusy(true)
    setError('')
    try {
      await call(api.session.$post({ json: { password } }))
      onDone()
    } catch (err) {
      setError(messageOf(err))
      setBusy(false)
      input.current?.select()
    }
  }

  return (
    <main className="h-screen min-h-[600px] p-2 supports-[height:100dvh]:h-[100dvh] sm:p-3">
      <div className="relative isolate grid h-full place-items-center overflow-hidden rounded-[28px] px-4 sm:rounded-[36px]">
        <Field className="-z-10" ceiling={900} />
        <div className="appear w-full max-w-[480px] rounded-[30px] border border-white/60 bg-white/35 p-2.5 shadow-window backdrop-blur-md dark:border-white/10 dark:bg-white/[0.06] sm:p-3">
          <form onSubmit={onSubmit} className="rounded-[20px] border border-ink/[0.06] bg-card px-6 py-9 sm:px-12 sm:py-12">
            <p className="text-lg font-semibold tracking-[-0.02em]">
              HK<span className="text-accent">_</span>
            </p>
            <h1 className="mt-8 text-[2rem] font-medium leading-tight tracking-[-0.03em]">Espace privé</h1>
            {/* Pour que le gestionnaire de mots de passe sache quoi enregistrer. */}
            <input type="text" name="username" autoComplete="username" value="hermeskongo" readOnly hidden />
            <label htmlFor="password" className="mb-2.5 mt-8 block text-sm font-medium">
              Mot de passe
            </label>
            <div className="relative">
              <input
                ref={input}
                id="password"
                name="password"
                type={shown ? 'text' : 'password'}
                autoComplete="current-password"
                autoCapitalize="none"
                spellCheck={false}
                autoFocus
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                aria-invalid={!!error}
                aria-describedby={error ? 'login-error' : undefined}
                className={`${field} min-h-[52px] pr-24 aria-[invalid=true]:ring-2 aria-[invalid=true]:ring-danger`}
              />
              <button type="button" onClick={() => setShown((v) => !v)} aria-pressed={shown} className="absolute inset-y-1 right-1 rounded-[10px] px-3 text-sm font-medium text-accentink hover:bg-ink/[0.05]">
                {shown ? 'Masquer' : 'Afficher'}
              </button>
            </div>
            {error && (
              <p id="login-error" role="alert" className="mt-2 text-sm font-medium text-danger">
                {error}
              </p>
            )}
            <Button as="button" type="submit" size="lg" aria-disabled={busy} className="mt-7 w-full aria-disabled:opacity-60">
              {busy ? 'Connexion…' : 'Se connecter'}
            </Button>
          </form>
        </div>
      </div>
    </main>
  )
}
