import { useCallback, useEffect, useRef, useState, type ReactNode, type RefObject } from 'react'
import { ApiError, call, messageOf } from './api'
import { longDate } from './dates'
import { barButton, Card, Confirm } from './ui'

/*
  Un contenu publié par versions (server/core/versions.ts), côté écran : le profil et
  les sections de l'accueil. On modifie, on enregistre un brouillon, on regarde l'aperçu,
  on publie, et on peut revenir à une version d'avant.
*/
export type Problem = { message: string; field?: string }
export const problemOf = (e: unknown): Problem => ({ message: e instanceof Error && !(e instanceof ApiError) ? e.message : messageOf(e), field: e instanceof ApiError ? e.field : undefined })
export const equal = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b)

type Version<C> = { id: number; publishedAt: string; content: C }
export type Screen<C> = { live: Version<C>; draft: C | null; previous: Version<C>[] }
type Response<T> = Parameters<typeof call<T>>[0]
type Id = { param: { id: string } }
/* Les routes d'un de ces contenus, telles que le client de l'API les donne. */
type Routes<C, D> = {
  $get: () => Response<D>
  draft: { $put: (body: { json: C }) => Response<D>; $delete: () => Response<D> }
  publish: { $post: (body: { json: C }) => Response<D> }
  versions: { ':id': { restore: { $post: (id: Id) => Response<D> } } }
}

/* `routes` et `clean` ne changent pas d'un affichage à l'autre : à déclarer hors de l'écran.
   `clean` : une ligne ajoutée puis laissée vide ne compte pas. */
export function useVersions<C extends object, D extends Screen<C>>(routes: Routes<C, D>, clean: (form: C) => C) {
  const [data, setData] = useState<D>()
  const [form, setForm] = useState<C>()
  const [error, setError] = useState('')
  const [busy, setBusy] = useState<'' | 'save' | 'publish' | 'drop' | 'restore'>('')
  const [problem, setProblem] = useState<Problem | null>(null)
  const [done, setDone] = useState('')
  const root = useRef<HTMLElement>(null)

  /* Montre ce que le serveur a gardé, aussi dans les champs. */
  const show = useCallback((fresh: D) => {
    setData(fresh)
    setForm(fresh.draft ?? fresh.live.content)
  }, [])
  const load = useCallback(async () => {
    try {
      show(await call(routes.$get()))
      setError('')
    } catch (e) {
      setError(messageOf(e))
    }
  }, [routes, show])
  useEffect(() => void load(), [load])

  // Le champ à corriger : sa ligne vient de s'ouvrir si elle était repliée.
  useEffect(() => {
    if (problem?.field) root.current?.querySelector<HTMLElement>(`[name="${CSS.escape(problem.field)}"]`)?.focus()
  }, [problem])

  const dirty = !!data && !!form && !equal(clean(form), data.draft ?? data.live.content)

  const run = async (what: typeof busy, action: () => Response<D>, message = '') => {
    if (busy) return
    setBusy(what)
    setProblem(null)
    setDone('')
    try {
      show(await call(action()))
      setDone(message)
    } catch (e) {
      setProblem(problemOf(e))
    } finally {
      setBusy('')
    }
  }
  /* Les lignes vides partent d'abord : le serveur et l'écran comptent alors pareil. */
  const cleaned = (): C => {
    const content = clean(form!)
    setForm(content)
    return content
  }
  return {
    data,
    form,
    error,
    load,
    root,
    busy,
    problem,
    setProblem,
    done,
    dirty,
    waiting: dirty || !!data?.draft,
    set: (part: Partial<C>) => {
      setDone('')
      setForm((f) => f && { ...f, ...part })
      setProblem((p) => (p?.field && p.field.split('.')[0]! in part ? null : p))
    },
    /* Ce que le serveur a gardé, sans toucher aux champs en cours. */
    refresh: setData,
    save: () => run('save', () => routes.draft.$put({ json: cleaned() })),
    publish: () => run('publish', () => routes.publish.$post({ json: cleaned() }), 'C’est en ligne'),
    drop: () => run('drop', () => routes.draft.$delete()),
    restore: (id: number) => run('restore', () => routes.versions[':id'].restore.$post({ param: { id: String(id) } })),
  }
}
export type Versions<C extends object, D extends Screen<C> = Screen<C>> = ReturnType<typeof useVersions<C, D>>

export const statusOf = ({ data, waiting }: Pick<Versions<object>, 'data' | 'waiting'>) => data && (waiting ? 'Modifications à publier' : 'En ligne, à jour')

/* La fiche, et sa barre pour enregistrer et publier. `upload` : un fichier est en route. */
export function Sheet({ v, label, preview, upload = false, children }: { v: Pick<Versions<object>, 'root' | 'waiting' | 'busy' | 'problem' | 'dirty' | 'data' | 'done' | 'save' | 'publish' | 'drop'>; label: string; preview: string; upload?: boolean; children: ReactNode }) {
  const blocked = !!v.busy || upload
  return (
    <article ref={v.root as RefObject<HTMLElement>} aria-label={label} className="rounded-[24px] bg-muted p-2">
      <div className="space-y-2">{children}</div>

      {v.waiting && (
        <div className="flex min-h-[44px] flex-wrap items-center gap-x-5 gap-y-2 px-3 pb-3 pt-5 sm:px-5">
          <Confirm label="Abandonner mes modifications" question="Revenir à ce qui est en ligne ?" verb="Abandonner" busy={blocked} onConfirm={() => void v.drop()} />
        </div>
      )}

      <div className={`sticky bottom-[max(0.5rem,env(safe-area-inset-bottom))] z-10 mt-2 rounded-[20px] bg-night p-2 text-white shadow-window ${v.waiting || upload || v.done || v.problem ? '' : 'hidden'}`}>
        {v.problem && <p role="alert" className="px-3 pb-2.5 pt-1.5 text-pretty text-sm font-medium text-[#FFB3AC]">{v.problem.message}</p>}
        <div className="flex flex-wrap items-center gap-2">
          <span role="status" className="min-h-[20px] min-w-0 flex-[1_1_96px] px-3 text-sm leading-tight text-white/70">
            {upload ? 'Envoi du fichier…' : v.dirty ? 'Non enregistré' : v.data?.draft ? 'Pas encore en ligne' : v.done}
          </span>
          {v.waiting && (
            <>
              {v.dirty ? (
                <button type="button" aria-disabled={blocked} onClick={() => !blocked && void v.save()} className={`${barButton} bg-white/[0.12]`}>
                  {v.busy === 'save' ? 'Enregistrement…' : 'Enregistrer'}
                </button>
              ) : (
                <a href={preview} target="_blank" rel="noopener" className={`${barButton} flex items-center bg-white/[0.12]`}>Voir l’aperçu</a>
              )}
              <button type="button" aria-disabled={blocked} onClick={() => !blocked && void v.publish()} className={`${barButton} bg-white text-coal`}>
                {v.busy === 'publish' ? 'Publication…' : 'Publier'}
              </button>
            </>
          )}
        </div>
      </div>
    </article>
  )
}

/* `parts` : les parties du contenu, pour dire en quoi une version diffère. */
export function History<C extends object>({ data, parts, busy, locked, onRestore }: { data: Screen<C>; parts: [string, (keyof C)[]][]; busy: boolean; locked: boolean; onRestore: (id: number) => Promise<void> }) {
  const [asked, setAsked] = useState(0)
  const differences = (a: C, b: C) => parts.filter(([, keys]) => keys.some((k) => !equal(a[k], b[k]))).map(([part]) => part)
  return (
    <Card title="Versions précédentes" text={`En ligne depuis ${longDate(data.live.publishedAt)}.`}>
      {!data.previous.length ? (
        <p className="text-pretty text-sm text-soft">Chaque publication garde la version d’avant : vous pourrez y revenir d’ici.</p>
      ) : (
        <>
          <ul className="-my-3 divide-y divide-ink/[0.08]">
            {data.previous.map((v) => (
              <li key={v.id} className="py-3">
                <p className="text-sm font-medium first-letter:uppercase">{longDate(v.publishedAt)}</p>
                <p className="mt-0.5 text-pretty text-sm text-soft">Ce qui change : {differences(v.content, data.live.content).join(', ')}</p>
                {!locked && (
                  <button type="button" disabled={busy} onClick={() => (setAsked(v.id), void onRestore(v.id))} className="mt-1 h-11 text-sm font-medium text-accentink underline-offset-4 hover:underline">
                    {busy && asked === v.id ? 'Un instant…' : 'Remettre en ligne'}
                  </button>
                )}
              </li>
            ))}
          </ul>
          {locked && <p className="text-pretty text-sm text-soft">Publiez ou abandonnez d’abord vos modifications pour revenir à une version.</p>}
        </>
      )}
    </Card>
  )
}
