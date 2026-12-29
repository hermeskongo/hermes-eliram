import { useCallback, useEffect, useRef, useState } from 'react'
import Button from '../src/ui/Button'
import Icon from '../src/ui/icons'
import { api, ApiError, call, messageOf, type Demande, type RequestList, type Status } from './api'
import { shortDate } from './dates'
import Detail from './Detail'
import { STATUS } from './status'
import { field, Notice } from './ui'

const REFRESH = 60_000 // de nouvelles demandes peuvent arriver page ouverte

/* La demande ouverte est dans l'adresse (#12) : le bouton retour du téléphone la
   referme, et recharger la page la garde. */
const readHash = () => Number(/^#(\d+)$/.exec(location.hash)?.[1]) || null
function useOpenId() {
  const [id, setId] = useState(readHash)
  useEffect(() => {
    const onChange = () => setId(readHash())
    addEventListener('hashchange', onChange)
    return () => removeEventListener('hashchange', onChange)
  }, [])
  return id
}

export default function Requests() {
  const [status, setStatus] = useState<Status>()
  const [search, setSearch] = useState('')
  const [q, setQ] = useState('') // la recherche, une fois la frappe terminée
  const [found, setFound] = useState<{ key: string; list: RequestList }>()
  const [error, setError] = useState('')
  const openId = useOpenId()
  const [opened, setOpened] = useState<Demande | 'gone'>()
  const turn = useRef(0) // seule la dernière question posée a le droit de répondre

  // Pendant qu'un nouveau filtre charge, l'ancienne liste reste, estompée.
  const key = `${status ?? ''}|${q}`
  const list = found?.list
  const stale = !!found && found.key !== key

  useEffect(() => {
    const t = setTimeout(() => setQ(search.trim()), 250)
    return () => clearTimeout(t)
  }, [search])

  const load = useCallback(async () => {
    const mine = ++turn.current
    try {
      const fresh = await call(api.admin.requests.$get({ query: { ...(status && { status }), ...(q && { q }) } }))
      if (mine !== turn.current) return
      setError('')
      setFound((old) => {
        // Les pages déjà dépliées restent affichées sous la première, rafraîchie.
        const last = fresh.items.at(-1)?.id
        const older = fresh.more && last && old?.key === key ? old.list.items.filter((i) => i.id < last) : []
        return { key, list: { ...fresh, items: [...fresh.items, ...older], more: older.length ? old!.list.more : fresh.more } }
      })
    } catch (e) {
      if (mine === turn.current) setError(messageOf(e))
    }
  }, [status, q, key])

  useEffect(() => {
    void load()
    const again = () => document.visibilityState === 'visible' && void load()
    const timer = setInterval(again, REFRESH)
    document.addEventListener('visibilitychange', again)
    return () => {
      clearInterval(timer)
      document.removeEventListener('visibilitychange', again)
    }
  }, [load])

  const more = async () => {
    const before = list?.items.at(-1)?.id
    if (!before) return
    const mine = ++turn.current
    try {
      const next = await call(api.admin.requests.$get({ query: { ...(status && { status }), ...(q && { q }), before: String(before) } }))
      if (mine === turn.current) setFound((old) => old && { key, list: { ...next, items: [...old.list.items, ...next.items] } })
    } catch (e) {
      if (mine === turn.current) setError(messageOf(e))
    }
  }

  // La demande ouverte : toujours relue sur le serveur, la liste peut dater.
  useEffect(() => {
    if (!openId) return setOpened(undefined)
    let live = true
    setOpened((o) => (o !== 'gone' && o?.id === openId ? o : undefined))
    call(api.admin.requests[':id'].$get({ param: { id: String(openId) } })).then(
      ({ item }) => live && setOpened(item),
      (e) => live && (e instanceof ApiError && e.status === 404 ? setOpened('gone') : setError(messageOf(e)))
    )
    return () => void (live = false)
  }, [openId])

  const close = () => {
    history.replaceState(null, '', location.pathname)
    dispatchEvent(new HashChangeEvent('hashchange')) // replaceState ne prévient personne
  }
  const edit = (items: (all: Demande[]) => Demande[]) => setFound((f) => f && { ...f, list: { ...f.list, items: items(f.list.items) } })

  const changed = (item: Demande) => {
    setOpened((o) => (o !== 'gone' && o?.id === item.id ? item : o))
    edit((all) => all.map((i) => (i.id === item.id ? item : i)))
    void load()
  }
  const removed = () => {
    edit((all) => all.filter((i) => i.id !== openId))
    close()
    void load()
  }

  const total = list ? Object.values(list.counts).reduce((a, n) => a + n, 0) : 0
  const fresh = list?.counts.nouvelle ?? 0
  useEffect(() => {
    document.title = `${fresh ? `(${fresh}) ` : ''}Demandes — Espace privé`
  }, [fresh])

  return (
    <main className={`mx-auto max-w-[1240px] px-3 pb-16 sm:px-5 lg:pt-10 ${openId ? 'pt-0' : 'pt-8'}`}>
      <div className={openId ? 'hidden lg:block' : ''}>
        <h1 className="text-[2.25rem] font-medium leading-tight tracking-[-0.035em]">Demandes</h1>
        <p className="mt-1 min-h-[24px] text-soft">{list && (fresh > 1 ? `${fresh} nouvelles demandes à lire` : fresh ? 'Une nouvelle demande à lire' : 'Tout est à jour')}</p>
        <div className="mt-6 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div role="group" aria-label="Filtrer par statut" className="no-scrollbar -mx-3 flex gap-1.5 overflow-x-auto px-3 py-1 sm:mx-0 sm:px-0.5">
            {([undefined, ...STATUS.map((s) => s.id)] as (Status | undefined)[]).map((s) => (
              <button
                key={s ?? 'toutes'}
                type="button"
                aria-pressed={status === s}
                onClick={() => setStatus(s)}
                className={`inline-flex h-10 shrink-0 items-center gap-2 rounded-full px-4 text-sm transition-colors duration-200 ${status === s ? 'bg-ink text-onink' : 'bg-muted text-ink/80 hover:bg-line'}`}
              >
                {s ? STATUS.find((x) => x.id === s)!.plural : 'Toutes'}
                <span className="tabular-nums opacity-60">{list ? (s ? list.counts[s] : total) : ''}</span>
              </button>
            ))}
          </div>
          <input type="search" value={search} onChange={(e) => setSearch(e.target.value)} aria-label="Chercher une demande" placeholder="Chercher un nom, un mot…" className={`${field} h-11 lg:w-[280px]`} />
        </div>
      </div>

      {error && (
        <p role="alert" className="mt-5 flex flex-wrap items-center gap-x-3 gap-y-1 rounded-2xl bg-danger/10 px-4 py-3 text-sm font-medium text-danger">
          {error}
          <button type="button" onClick={() => void load()} className="underline underline-offset-4">
            Réessayer
          </button>
        </p>
      )}

      <div className={`grid items-start ${openId ? 'mt-2 lg:mt-5' : 'mt-5'}  gap-4 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]`}>
        <section aria-label="Liste" aria-busy={stale} className={`min-w-0 transition-opacity duration-200 ${stale ? 'opacity-50' : ''} ${openId ? 'hidden lg:block' : ''}`}>
          {list && !list.items.length && (
            <div className="rounded-[24px] bg-muted px-5">
              {q || status ? (
                <Notice title="Aucune demande ne correspond" action="Tout afficher" onAction={() => (setSearch(''), setQ(''), setStatus(undefined))} />
              ) : (
                <Notice title="Aucune demande pour l’instant" text="Elles arriveront ici dès qu’une personne enverra le formulaire du site." />
              )}
            </div>
          )}
          <ul className="space-y-2">
            {list?.items.map((r) => (
              <li key={r.id}>
                <a
                  href={`#${r.id}`}
                  aria-current={r.id === openId || undefined}
                  className={`block rounded-[20px] px-4 py-3.5 transition-colors duration-200 sm:px-5 ${r.id === openId ? 'bg-accentsoft' : 'bg-muted hover:bg-line/70'}`}
                >
                  <span className="flex items-baseline gap-3">
                    <span className={`min-w-0 flex-1 truncate ${r.status === 'nouvelle' ? 'font-semibold' : 'font-medium'}`}>
                      {r.name}
                      {r.company && <span className="font-normal text-soft"> · {r.company}</span>}
                    </span>
                    <time dateTime={r.createdAt} className="shrink-0 text-[13px] tabular-nums text-soft">{shortDate(r.createdAt)}</time>
                  </span>
                  <span className="mt-1 flex items-center gap-2 text-sm">
                    <span className="min-w-0 flex-1 truncate text-soft">{r.message ? `${r.type} · ${r.message}` : r.type}</span>
                    <StatusTag status={r.status} />
                  </span>
                </a>
              </li>
            ))}
          </ul>
          {list?.more && (
            <Button as="button" type="button" tone="muted" icon="" onClick={() => void more()} className="mt-3 w-full">
              Voir les demandes plus anciennes
            </Button>
          )}
        </section>

        <section aria-label="Demande ouverte" className={openId ? 'min-w-0 lg:sticky lg:top-[88px]' : 'hidden min-w-0 lg:sticky lg:top-[88px] lg:block'}>
          {openId && (
            <button type="button" onClick={close} className="mb-3 inline-flex h-11 items-center gap-2 rounded-full pr-4 text-[15px] font-medium text-accentink lg:hidden">
              <Icon name="chevron" className="h-4 w-4 rotate-180" /> Toutes les demandes
            </button>
          )}
          {opened === 'gone' ? (
            <div className="rounded-[24px] bg-muted px-5"><Notice title="Cette demande n’existe plus" action="Fermer" onAction={close} /></div>
          ) : opened ? (
            <Detail key={opened.id} item={opened} onChange={changed} onRemove={removed} />
          ) : (
            !openId && !!list?.items.length && <div className="rounded-[24px] bg-muted px-5"><Notice title="Choisissez une demande" text="Son message et vos notes s’afficheront ici." /></div>
          )}
        </section>
      </div>
    </main>
  )
}

function StatusTag({ status }: { status: Status }) {
  const s = STATUS.find((x) => x.id === status)!
  return (
    <span className="inline-flex shrink-0 items-center gap-1.5 text-[13px] text-ink/75">
      <span aria-hidden="true" className={`h-2 w-2 rounded-full ${s.dot}`} />
      {s.label}
    </span>
  )
}
