import { useCallback, useEffect, useState } from 'react'
import Button from '../src/ui/Button'
import Icon from '../src/ui/icons'
import { api, call, messageOf, type ArticleLigne } from './api'
import ArticleEditor from './ArticleEditor'
import { shortDate } from './dates'
import { replaceRoute } from './route'
import { Failure, NewItem, Notice, plural } from './ui'

const stateOf = (a: ArticleLigne) =>
  [a.online ? `En ligne · ${shortDate(a.publishedAt!)}` : a.publishedAt ? 'Retiré du site' : 'Brouillon', a.pending && a.publishedAt && 'modifié'].filter(Boolean).join(' · ')

export default function Articles({ openId }: { openId: number | null }) {
  const [items, setItems] = useState<ArticleLigne[]>()
  const [error, setError] = useState('')
  const [adding, setAdding] = useState(false)

  const load = useCallback(async () => {
    try {
      setItems((await call(api.admin.articles.$get())).items)
      setError('')
    } catch (e) {
      setError(messageOf(e))
    }
  }, [])
  useEffect(() => {
    document.title = 'Articles — Espace privé'
    void load()
  }, [load])

  const online = items?.filter((a) => a.online).length ?? 0
  const drafts = (items?.length ?? 0) - online
  const create = async (title: string) => {
    const { item } = await call(api.admin.articles.$post({ json: { title } }))
    setAdding(false)
    void load()
    location.hash = `#articles/${item.id}`
  }

  return (
    <main className={`mx-auto max-w-[1240px] px-3 pb-16 sm:px-5 lg:pt-10 ${openId ? 'pt-3' : 'pt-8'}`}>
      <div className={`flex-wrap items-end justify-between gap-4 ${openId ? 'hidden lg:flex' : 'flex'}`}>
        <div>
          <h1 className="text-[2.25rem] font-medium leading-tight tracking-[-0.035em]">Articles</h1>
          <p className="mt-1 min-h-[24px] text-soft">{!!items?.length && [`${online} en ligne`, drafts && plural(drafts, 'brouillon')].filter(Boolean).join(', ')}</p>
        </div>
        {!adding && (
          <Button as="button" type="button" icon="" onClick={() => setAdding(true)}>
            <Icon name="plus" /> Nouvel article
          </Button>
        )}
      </div>
      {adding && <NewItem label="Titre de l’article" max={120} hidden={!!openId} onCreate={create} onCancel={() => setAdding(false)} />}

      {error && <Failure message={error} onRetry={() => void load()} />}

      <div className={`grid items-start gap-4 lg:mt-6 lg:grid-cols-[minmax(0,4fr)_minmax(0,8fr)] ${openId ? '' : 'mt-6'}`}>
        <section aria-label="Liste" className={`min-w-0 lg:sticky lg:top-[88px] lg:max-h-[calc(100vh-104px)] lg:overflow-y-auto lg:rounded-[20px] ${openId ? 'hidden lg:block' : ''}`}>
          {items && !items.length && (
            <div className="rounded-[24px] bg-muted px-5"><Notice title="Aucun article pour l’instant" text="La rubrique « Articles » apparaît sur le site avec le premier article publié." action="Écrire le premier" onAction={() => setAdding(true)} /></div>
          )}
          <ul className="space-y-2">
            {items?.map((a) => (
              <li key={a.id}>
                <a href={`#articles/${a.id}`} aria-current={a.id === openId || undefined} className={`flex items-center gap-3.5 rounded-[20px] p-4 transition-colors duration-200 ${a.id === openId ? 'bg-accentsoft' : 'bg-muted hover:bg-line/70'}`}>
                  <span className="min-w-0 flex-1">
                    <span className="line-clamp-2 break-words font-medium leading-snug">{a.title}</span>
                    <span className="mt-1 flex items-center gap-1.5 text-[13px] text-ink/70">
                      <span aria-hidden="true" className={`h-2 w-2 shrink-0 rounded-full ${a.online ? 'bg-[#2FB573]' : 'bg-soft/50'}`} />
                      <span className="truncate">{stateOf(a)}</span>
                    </span>
                  </span>
                  {a.cover && <span aria-hidden="true" className="relative aspect-[3/2] w-[72px] shrink-0 overflow-hidden rounded-xl bg-line"><img src={a.cover} alt="" className="absolute inset-0 h-full w-full object-cover" /></span>}
                </a>
              </li>
            ))}
          </ul>
        </section>

        <section aria-label="Article ouvert" className={openId ? 'min-w-0' : 'hidden min-w-0 lg:block'}>
          {openId && (
            <a href="#articles" className="mb-2 inline-flex h-11 items-center gap-2 pr-4 text-[15px] font-medium text-accentink lg:hidden">
              <Icon name="chevron" className="h-4 w-4 rotate-180" /> Tous les articles
            </a>
          )}
          {openId ? (
            <ArticleEditor
              key={openId}
              id={openId}
              onChange={() => void load()}
              onRemove={() => {
                void load()
                replaceRoute('#articles')
              }}
            />
          ) : (
            !!items?.length && <div className="rounded-[24px] bg-muted px-5"><Notice title="Choisissez un article" text="Vous pourrez l’écrire, le relire et décider quand il est en ligne." /></div>
          )}
        </section>
      </div>
    </main>
  )
}
