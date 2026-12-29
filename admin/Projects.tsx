import { useCallback, useEffect, useState, type FormEvent } from 'react'
import { motion, useReducedMotion } from 'framer-motion'
import Button from '../src/ui/Button'
import Icon from '../src/ui/icons'
import { api, ApiError, call, messageOf, type Projet } from './api'
import Editor from './Editor'
import { replaceRoute } from './route'
import { field, Move, Notice, Thumb } from './ui'

const byOrder = (a: Projet, b: Projet) => a.position - b.position || a.id - b.id
const plural = (n: number, one: string) => `${n} ${one}${n > 1 ? 's' : ''}`

export default function Projects({ openId }: { openId: number | null }) {
  const [items, setItems] = useState<Projet[]>()
  const [error, setError] = useState('')
  const [adding, setAdding] = useState(false)
  const [moving, setMoving] = useState(false)
  const reduce = useReducedMotion()

  const load = useCallback(async () => {
    try {
      setItems((await call(api.admin.projects.$get())).items)
      setError('')
    } catch (e) {
      setError(messageOf(e))
    }
  }, [])
  useEffect(() => void load(), [load])
  useEffect(() => {
    document.title = 'Projets — Espace privé'
  }, [])

  const opened = items?.find((p) => p.id === openId)
  const online = items?.filter((p) => p.status === 'publie').length ?? 0
  const drafts = (items?.length ?? 0) - online

  const move = async (index: number, by: number) => {
    if (!items || moving) return
    const next = [...items]
    next.splice(index + by, 0, ...next.splice(index, 1))
    setItems(next)
    setMoving(true)
    try {
      await call(api.admin.projects.order.$put({ json: { ids: next.map((p) => p.id) } }))
      setItems((all) => all?.map((p) => ({ ...p, position: next.findIndex((n) => n.id === p.id) + 1 })))
      setError('')
    } catch (e) {
      setItems(items)
      setError(messageOf(e))
    } finally {
      setMoving(false)
    }
  }
  const changed = (item: Projet) => setItems((all) => all?.map((p) => (p.id === item.id ? item : p)))
  const removed = (id: number) => {
    setItems((all) => all?.filter((p) => p.id !== id))
    replaceRoute('#projets')
  }
  const created = (item: Projet) => {
    setItems((all) => [item, ...(all ?? [])].sort(byOrder))
    setAdding(false)
    location.hash = `projets/${item.id}`
  }

  return (
    <main className={`mx-auto max-w-[1240px] px-3 pb-16 sm:px-5 lg:pt-10 ${openId ? 'pt-3' : 'pt-8'}`}>
      <div className={`flex-wrap items-end justify-between gap-4 ${openId ? 'hidden lg:flex' : 'flex'}`}>
        <div>
          <h1 className="text-[2.25rem] font-medium leading-tight tracking-[-0.035em]">Projets</h1>
          <p className="mt-1 min-h-[24px] text-soft">{items && [`${online} en ligne`, drafts && plural(drafts, 'brouillon')].filter(Boolean).join(', ')}</p>
        </div>
        {!adding && (
          <Button as="button" type="button" icon="" onClick={() => setAdding(true)}>
            <Icon name="plus" /> Nouveau projet
          </Button>
        )}
      </div>
      {adding && <NewProject hidden={!!openId} onDone={created} onCancel={() => setAdding(false)} />}

      {error && (
        <p role="alert" className="mt-5 flex flex-wrap items-center gap-x-3 gap-y-1 rounded-2xl bg-danger/10 px-4 py-3 text-sm font-medium text-danger">
          {error}
          <button type="button" onClick={() => void load()} className="underline underline-offset-4">Réessayer</button>
        </p>
      )}

      <div className={`grid items-start gap-4 lg:mt-6 lg:grid-cols-[minmax(0,4fr)_minmax(0,8fr)] ${openId ? '' : 'mt-6'}`}>
        <section aria-label="Liste" className={`min-w-0 lg:sticky lg:top-[88px] lg:max-h-[calc(100vh-104px)] lg:overflow-y-auto lg:rounded-[20px] ${openId ? 'hidden lg:block' : ''}`}>
          {items && !items.length && (
            <div className="rounded-[24px] bg-muted px-5"><Notice title="Aucun projet pour l’instant" action="Créer le premier" onAction={() => setAdding(true)} /></div>
          )}
          <ul className="space-y-2">
            {items?.map((p, i) => (
              <motion.li key={p.id} layout={reduce ? false : 'position'} transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }} className={`flex items-center rounded-[20px] transition-colors duration-200 ${p.id === openId ? 'bg-accentsoft' : 'bg-muted hover:bg-line/70'}`}>
                <a href={`#projets/${p.id}`} aria-current={p.id === openId || undefined} className="flex min-w-0 flex-1 items-center gap-3.5 rounded-[20px] p-2.5">
                  <span aria-hidden="true" className="w-[72px] shrink-0 overflow-hidden rounded-xl"><Thumb p={p} /></span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-medium">{p.name}</span>
                    <span className="mt-0.5 flex items-center gap-1.5 text-[13px] text-ink/70">
                      <span aria-hidden="true" className={`h-2 w-2 shrink-0 rounded-full ${p.status === 'publie' ? 'bg-[#2FB573]' : 'bg-soft/50'}`} />
                      <span className="truncate">{p.status === 'publie' ? (p.featured ? 'En ligne · mis en avant' : 'En ligne') : 'Brouillon'}</span>
                    </span>
                  </span>
                </a>
                <span className="flex shrink-0 pr-1.5">
                  <Move icon="up" label={`Monter ${p.name}`} disabled={i === 0} onClick={() => void move(i, -1)} />
                  <Move icon="down" label={`Descendre ${p.name}`} disabled={i === items.length - 1} onClick={() => void move(i, 1)} />
                </span>
              </motion.li>
            ))}
          </ul>
        </section>

        <section aria-label="Projet ouvert" className={openId ? 'min-w-0' : 'hidden min-w-0 lg:block'}>
          {openId && (
            <a href="#projets" className="mb-2 inline-flex h-11 items-center gap-2 pr-4 text-[15px] font-medium text-accentink lg:hidden">
              <Icon name="chevron" className="h-4 w-4 rotate-180" /> Tous les projets
            </a>
          )}
          {opened ? (
            <Editor key={opened.id} item={opened} onChange={changed} onRemove={() => removed(opened.id)} />
          ) : openId && items ? (
            <div className="rounded-[24px] bg-muted px-5"><Notice title="Ce projet n’existe plus" action="Fermer" onAction={() => replaceRoute('#projets')} /></div>
          ) : (
            !!items?.length && <div className="rounded-[24px] bg-muted px-5"><Notice title="Choisissez un projet" text="Vous pourrez changer ses textes, ses images et décider quand il est en ligne." /></div>
          )}
        </section>
      </div>
    </main>
  )
}

function NewProject({ hidden, onDone, onCancel }: { hidden: boolean; onDone: (item: Projet) => void; onCancel: () => void }) {
  const [name, setName] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const submit = async (e: FormEvent) => {
    e.preventDefault()
    if (busy) return
    setBusy(true)
    try {
      onDone((await call(api.admin.projects.$post({ json: { name } }))).item)
    } catch (e) {
      setError(e instanceof ApiError ? e.message : messageOf(e))
      setBusy(false)
    }
  }
  return (
    <form onSubmit={(e) => void submit(e)} className={`mt-5 rounded-[24px] bg-muted p-5 ${hidden ? 'hidden lg:block' : ''}`}>
      <label htmlFor="new-name" className="mb-2 block text-sm font-medium">Nom du projet</label>
      <div className="flex flex-wrap gap-2">
        <input id="new-name" autoFocus required maxLength={80} value={name} onChange={(e) => (setName(e.target.value), setError(''))} aria-describedby="new-help" className={`${field} h-11 min-w-0 flex-[1_1_240px] !bg-card`} />
        <Button as="button" type="submit" icon="">Créer le brouillon</Button>
        <Button as="button" type="button" tone="white" icon="" onClick={onCancel}>Annuler</Button>
      </div>
      <p id="new-help" role={error ? 'alert' : undefined} className={`mt-2.5 text-sm ${error ? 'font-medium text-danger' : 'text-soft'}`}>{error || 'Rien n’est visible sur le site tant que vous ne publiez pas.'}</p>
    </form>
  )
}
