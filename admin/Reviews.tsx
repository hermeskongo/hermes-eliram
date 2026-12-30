import { useEffect, useState, type FormEvent } from 'react'
import { motion, useReducedMotion } from 'framer-motion'
import Button from '../src/ui/Button'
import Icon from '../src/ui/icons'
import { api, call, messageOf, type Avis, type Projet } from './api'
import { useList } from './list'
import ReviewEditor, { LangSelect, ProjectSelect, stateOf } from './ReviewEditor'
import { replaceRoute } from './route'
import { field, Move, Notice, plural, Switch } from './ui'

const fetchAll = () => call(api.admin.reviews.$get())
const saveOrder = (ids: number[]) => call(api.admin.reviews.order.$put({ json: { ids } }))

export default function Reviews({ openId }: { openId: number | null }) {
  const { items, error, setError, load, move, changed, removed, added } = useList('#avis', fetchAll, saveOrder)
  const [projects, setProjects] = useState<Projet[]>([])
  const [adding, setAdding] = useState(false)
  const reduce = useReducedMotion()
  useEffect(() => {
    document.title = 'Avis — Espace privé'
    // Sans la liste des projets, tout marche sauf le choix du projet.
    call(api.admin.projects.$get()).then((r) => setProjects(r.items), (e) => setError(messageOf(e)))
  }, [setError])

  const opened = items?.find((r) => r.id === openId)
  const count = (id: string) => items?.filter((r) => stateOf(r).id === id).length ?? 0
  const toggle = async (r: Avis) => {
    try {
      changed((await call(api.admin.reviews[':id'].$patch({ param: { id: String(r.id) }, json: { status: r.status === 'publie' ? 'brouillon' : 'publie' } }))).item)
      setError('')
    } catch (e) {
      setError(messageOf(e))
    }
  }

  return (
    <main className={`mx-auto max-w-[1240px] px-3 pb-16 sm:px-5 lg:pt-10 ${openId ? 'pt-3' : 'pt-8'}`}>
      <div className={`flex-wrap items-end justify-between gap-4 ${openId ? 'hidden lg:flex' : 'flex'}`}>
        <div>
          <h1 className="text-[2.25rem] font-medium leading-tight tracking-[-0.035em]">Avis</h1>
          <p className="mt-1 min-h-[24px] text-soft">
            {items && [plural(count('online'), 'visible'), count('new') && `${count('new')} à valider`, count('waiting') && `${count('waiting')} en attente`].filter(Boolean).join(', ')}
          </p>
        </div>
        {!adding && (
          <Button as="button" type="button" icon="" onClick={() => setAdding(true)}>
            <Icon name="plus" /> Nouvel avis
          </Button>
        )}
      </div>
      {adding && (
        <NewReview
          hidden={!!openId}
          projects={projects}
          onDone={(item) => {
            setAdding(false)
            added(item)
          }}
          onCancel={() => setAdding(false)}
        />
      )}

      {error && (
        <p role="alert" className="mt-5 flex flex-wrap items-center gap-x-3 gap-y-1 rounded-2xl bg-danger/10 px-4 py-3 text-sm font-medium text-danger">
          {error}
          <button type="button" onClick={() => void load()} className="underline underline-offset-4">Réessayer</button>
        </p>
      )}

      <div className={`grid items-start gap-4 lg:mt-6 lg:grid-cols-[minmax(0,4fr)_minmax(0,8fr)] ${openId ? '' : 'mt-6'}`}>
        <section aria-label="Liste" className={`min-w-0 lg:sticky lg:top-[88px] lg:max-h-[calc(100vh-104px)] lg:overflow-y-auto lg:rounded-[20px] ${openId ? 'hidden lg:block' : ''}`}>
          {items && !items.length && (
            <div className="rounded-[24px] bg-muted px-5"><Notice title="Aucun avis pour l’instant" action="Ajouter le premier" onAction={() => setAdding(true)} /></div>
          )}
          <ul className="space-y-2">
            {items?.map((r, i) => {
              const state = stateOf(r)
              return (
                <motion.li key={r.id} layout={reduce ? false : 'position'} transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }} className={`flex items-center rounded-[20px] transition-colors duration-200 ${r.id === openId ? 'bg-accentsoft' : 'bg-muted hover:bg-line/70'}`}>
                  <a href={`#avis/${r.id}`} aria-current={r.id === openId || undefined} className="min-w-0 flex-1 rounded-[20px] py-3.5 pl-4 pr-2">
                    <span className="block truncate font-medium">{r.author}</span>
                    <span className="mt-0.5 flex items-center gap-1.5 text-[13px] text-ink/70">
                      <span aria-hidden="true" className={`h-2 w-2 shrink-0 rounded-full ${state.dot}`} />
                      <span className="truncate">{state.label}{r.company && ` · ${r.company}`}</span>
                    </span>
                  </a>
                  {r.quote && (
                    <label className="flex h-11 shrink-0 cursor-pointer items-center px-1" title={r.status === 'publie' ? 'Masquer' : 'Afficher'}>
                      <Switch aria-label={`Afficher l’avis de ${r.author} sur le site`} checked={r.status === 'publie'} onChange={() => void toggle(r)} />
                    </label>
                  )}
                  <span className="flex shrink-0 pr-1.5">
                    <Move icon="up" label={`Monter l’avis de ${r.author}`} disabled={i === 0} onClick={() => void move(i, -1)} />
                    <Move icon="down" label={`Descendre l’avis de ${r.author}`} disabled={i === items.length - 1} onClick={() => void move(i, 1)} />
                  </span>
                </motion.li>
              )
            })}
          </ul>
        </section>

        <section aria-label="Avis ouvert" className={openId ? 'min-w-0' : 'hidden min-w-0 lg:block'}>
          {openId && (
            <a href="#avis" className="mb-2 inline-flex h-11 items-center gap-2 pr-4 text-[15px] font-medium text-accentink lg:hidden">
              <Icon name="chevron" className="h-4 w-4 rotate-180" /> Tous les avis
            </a>
          )}
          {opened ? (
            <ReviewEditor key={opened.id} item={opened} projects={projects} onChange={changed} onRemove={() => removed(opened.id)} />
          ) : openId && items ? (
            <div className="rounded-[24px] bg-muted px-5"><Notice title="Cet avis n’existe plus" action="Fermer" onAction={() => replaceRoute('#avis')} /></div>
          ) : (
            !!items?.length && <div className="rounded-[24px] bg-muted px-5"><Notice title="Choisissez un avis" text="Ou créez un lien pour demander le sien à un client." /></div>
          )}
        </section>
      </div>
    </main>
  )
}

const WAYS = [
  { invite: true, title: 'Demander au client', text: 'Un lien rien que pour lui, où il écrit son avis lui-même.' },
  { invite: false, title: 'Recopier un avis', text: 'Déjà publié ailleurs, sur Upwork par exemple.' },
]

function NewReview({ hidden, projects, onDone, onCancel }: { hidden: boolean; projects: Projet[]; onDone: (item: Avis) => void; onCancel: () => void }) {
  const [invite, setInvite] = useState(true)
  const [author, setAuthor] = useState('')
  const [project, setProject] = useState('')
  const [lang, setLang] = useState<Avis['lang']>('fr')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const submit = async (e: FormEvent) => {
    e.preventDefault()
    if (busy) return
    setBusy(true)
    try {
      onDone((await call(api.admin.reviews.$post({ json: { author, invite, lang, projectId: Number(project) || null } }))).item)
    } catch (e) {
      setError(messageOf(e))
      setBusy(false)
    }
  }
  return (
    <form onSubmit={(e) => void submit(e)} className={`mt-5 rounded-[24px] bg-muted p-2 ${hidden ? 'hidden lg:block' : ''}`}>
      <div className="space-y-5 rounded-[18px] bg-card p-5 shadow-tile sm:p-7">
        <fieldset>
          <legend className="sr-only">Comment ajouter cet avis</legend>
          <div className="grid gap-2 sm:grid-cols-2">
            {WAYS.map((w) => (
              <label key={w.title} className="relative cursor-pointer">
                <input type="radio" name="way" checked={invite === w.invite} onChange={() => setInvite(w.invite)} className="peer sr-only" />
                <span className="block h-full rounded-2xl p-4 ring-1 ring-inset ring-ink/10 transition-shadow duration-200 hover:ring-ink/25 peer-checked:bg-accentsoft peer-checked:ring-2 peer-checked:ring-accent peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-accent">
                  <span className="block font-medium">{w.title}</span>
                  <span className="mt-1 block text-pretty text-sm text-ink/70">{w.text}</span>
                </span>
              </label>
            ))}
          </div>
        </fieldset>
        <div className="grid gap-5 sm:grid-cols-3">
          <div className="min-w-0">
            <label htmlFor="new-author" className="mb-2 block text-sm font-medium">Nom du client</label>
            <input id="new-author" required maxLength={80} value={author} onChange={(e) => (setAuthor(e.target.value), setError(''))} className={`${field} h-11`} />
          </div>
          <ProjectSelect id="new-project" projects={projects} value={project} onChange={setProject} />
          <LangSelect id="new-lang" label={invite ? 'Sa langue' : 'Langue de l’avis'} value={lang} onChange={setLang} />
        </div>
        {error && <p role="alert" className="text-sm font-medium text-danger">{error}</p>}
        <div className="flex flex-wrap gap-2">
          <Button as="button" type="submit" icon="">{invite ? 'Créer le lien' : 'Continuer'}</Button>
          <Button as="button" type="button" tone="muted" icon="" onClick={onCancel}>Annuler</Button>
        </div>
      </div>
    </form>
  )
}
