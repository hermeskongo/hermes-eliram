import { useCallback, useEffect, useRef, useState } from 'react'
import { content as site } from '../src/content'
import Button from '../src/ui/Button'
import { api, ApiError, call, messageOf, type Article, type ArticleTexte } from './api'
import { dayDate } from './dates'
import { uploadImage } from './files'
import { askBeforeLeaving, replaceRoute, useLeaveGuard } from './route'
import { barButton, Card, Confirm, Failure, FileButton, Notice, Remove, Text } from './ui'
import Writer from './Writer'

type Problem = { message: string; field?: string }
type Form = { slug: string; content: ArticleTexte }
const problemOf = (e: unknown): Problem => ({ message: e instanceof Error && !(e instanceof ApiError) ? e.message : messageOf(e), field: e instanceof ApiError ? e.field : undefined })

const formOf = (a: Article): Form => ({ slug: a.slug, content: (a.draft ?? a.live)! })
const equal = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b)

const TOPICS = [
  { value: 'conseils', label: site.articles.topics.conseils, text: 'Pour quelqu’un qui a un projet, sans vocabulaire technique.' },
  { value: 'technique', label: site.articles.topics.technique, text: 'Pour les développeurs.' },
] as const

/* `onChange` : la liste à gauche doit se remettre à jour. */
export default function ArticleEditor({ id, onChange, onRemove }: { id: number; onChange: () => void; onRemove: () => void }) {
  const [item, setItem] = useState<Article>()
  const [missing, setMissing] = useState(false)
  const [error, setError] = useState('')
  const param = { id: String(id) }

  const load = useCallback(async () => {
    try {
      setItem((await call(api.admin.articles[':id'].$get({ param: { id: String(id) } }))).item)
      setError('')
    } catch (e) {
      if (e instanceof ApiError && e.status === 404) setMissing(true)
      else setError(messageOf(e))
    }
  }, [id])
  useEffect(() => void load(), [load])

  if (missing) return <div className="rounded-[24px] bg-muted px-5"><Notice title="Cet article n’existe plus" action="Fermer" onAction={() => replaceRoute('#articles')} /></div>
  if (error) return <Failure message={error} onRetry={() => void load()} />
  if (!item) return null
  return (
    <Sheet
      item={item}
      param={param}
      onSaved={(fresh) => {
        setItem(fresh)
        onChange()
      }}
      onRemove={onRemove}
    />
  )
}

function Sheet({ item, param, onSaved, onRemove }: { item: Article; param: { id: string }; onSaved: (item: Article) => void; onRemove: () => void }) {
  const [form, setForm] = useState(() => formOf(item))
  const [busy, setBusy] = useState<'' | 'save' | 'publish' | 'hide' | 'drop' | 'remove'>('')
  const [uploading, setUploading] = useState(false)
  const [problem, setProblem] = useState<Problem | null>(null)
  const [done, setDone] = useState('')
  const root = useRef<HTMLElement>(null)

  const { content } = form
  const dirty = !equal(form, formOf(item))
  const waiting = dirty || !!item.draft || !item.online
  useLeaveGuard(dirty || uploading)

  const change = (next: (form: Form) => Form, field: string) => {
    setDone('')
    setForm(next)
    setProblem((p) => (p?.field?.split('.').pop() === field ? null : p))
  }
  const set = <K extends keyof ArticleTexte>(key: K, value: ArticleTexte[K]) => change((f) => ({ ...f, content: { ...f.content, [key]: value } }), key)

  const run = async (what: typeof busy, action: () => Promise<{ item: Article }>, message = '') => {
    if (busy || uploading) return
    setBusy(what)
    setProblem(null)
    setDone('')
    try {
      const fresh = (await action()).item
      // Ce qui a été tapé pendant l'envoi reste.
      setForm((f) => (f === form ? formOf(fresh) : f))
      onSaved(fresh)
      setDone(message)
    } catch (e) {
      const found = problemOf(e)
      setProblem(found)
      const name = found.field?.split('.').pop()
      if (name) root.current?.querySelector<HTMLElement>(`[name="${CSS.escape(name)}"]`)?.focus()
    } finally {
      setBusy('')
    }
  }
  const remove = async () => {
    setBusy('remove')
    try {
      await call(api.admin.articles[':id'].$delete({ param }))
      askBeforeLeaving(null)
      onRemove()
    } catch (e) {
      setProblem(problemOf(e))
      setBusy('')
    }
  }
  const upload = async (file: File) => {
    if (uploading) return null
    setUploading(true)
    setProblem(null)
    try {
      return await uploadImage(file)
    } catch (e) {
      setProblem(problemOf(e))
      return null
    } finally {
      setUploading(false)
    }
  }
  const wrong = (name: string) => (problem?.field?.split('.').pop() === name ? problem.message : undefined)
  const preview = `/articles/${item.slug}`

  return (
    <article ref={root} className="rounded-[24px] bg-muted p-2">
      <header className="flex flex-wrap items-center justify-between gap-x-4 gap-y-3 px-3 pb-4 pt-3 sm:px-5">
        <div className="min-w-0">
          <h2 className="break-words text-[1.75rem] font-medium leading-tight tracking-[-0.03em]">{formOf(item).content.title}</h2>
          <p className="mt-1 flex items-center gap-2 text-sm text-ink/75">
            <span aria-hidden="true" className={`h-2 w-2 shrink-0 rounded-full ${item.online ? 'bg-[#2FB573]' : 'bg-soft/50'}`} />
            {item.online ? `En ligne depuis le ${dayDate(item.publishedAt!)}` : item.publishedAt ? 'Retiré du site' : 'Brouillon, visible par vous seul'}
          </p>
        </div>
        {item.online && <Button tone="white" icon="out" href={preview} target="_blank" rel="noopener">Voir la page</Button>}
      </header>

      <div className="space-y-2">
        <Card title="L’essentiel">
          <Text name="title" label="Titre" max={120} value={content.title} onChange={(v) => set('title', v)} error={wrong('title')} />
          <Text name="summary" label="Résumé" max={300} rows={3} value={content.summary} onChange={(v) => set('summary', v)} error={wrong('summary')} hint="Une ou deux phrases : dans la liste, en haut de l’article et sous le lien partagé." />
          <fieldset>
            <legend className="mb-2 text-sm font-medium">Rubrique</legend>
            <div className="grid gap-2 sm:grid-cols-2">
              {TOPICS.map((t) => (
                <label key={t.value} className={`cursor-pointer rounded-2xl p-4 ring-inset transition-shadow duration-200 focus-within:ring-2 focus-within:ring-accent ${content.topic === t.value ? 'bg-accentsoft ring-2 ring-accent' : 'bg-muted ring-1 ring-ink/[0.08]'}`}>
                  <input type="radio" name="topic" checked={content.topic === t.value} onChange={() => set('topic', t.value)} className="sr-only" />
                  <span className="block font-medium">{t.label}</span>
                  <span className="mt-0.5 block text-pretty text-sm text-ink/70">{t.text}</span>
                </label>
              ))}
            </div>
          </fieldset>
          <div>
            <p className="mb-2 text-sm font-medium">Image principale</p>
            <div className="flex flex-wrap items-center gap-4">
              {content.cover && <div className="relative aspect-[16/9] w-full max-w-[260px] overflow-hidden rounded-2xl bg-line ring-1 ring-ink/[0.08]"><img src={content.cover} alt="" className="absolute inset-0 h-full w-full object-cover" /></div>}
              <div className="flex flex-wrap gap-2">
                <FileButton label={content.cover ? 'Changer l’image' : 'Choisir une image'} onFiles={([file]) => file && void upload(file).then((image) => image && set('cover', image.src))} />
                {content.cover && <Button as="button" type="button" tone="muted" icon="" onClick={() => set('cover', '')}>Retirer</Button>}
              </div>
            </div>
            <p className="mt-2.5 text-pretty text-sm text-soft">Facultative, en largeur de préférence. Elle apparaît aussi quand le lien est partagé.</p>
          </div>
        </Card>

        <section className="rounded-[18px] bg-card p-5 shadow-tile sm:p-7">
          <Writer value={content.body} onChange={(v) => set('body', v)} onImage={async (file) => upload(file).then((image) => image && `${image.src}#${image.w}x${image.h}`)} error={wrong('body')} />
        </section>

        <Card title="Adresse de la page">
          {item.publishedAt ? (
            <p className="text-pretty text-[15px] leading-relaxed text-soft">
              <span className="break-all font-medium text-ink">/articles/{item.slug}</span>
              <br />
              Elle ne change plus depuis la première publication, pour que les liens déjà envoyés marchent toujours.
            </p>
          ) : (
            <Text name="slug" label="Après /articles/" max={60} value={form.slug} onChange={(slug) => change((f) => ({ ...f, slug }), 'slug')} error={wrong('slug')} hint="En minuscules, sans accent ni espace. Elle sera figée à la première publication." />
          )}
        </Card>
      </div>

      <div className="flex min-h-[44px] flex-wrap items-center gap-x-5 gap-y-2 px-3 pb-3 pt-5 sm:px-5">
        {item.online && (
          <button type="button" disabled={!!busy || dirty} title={dirty ? 'Enregistrez d’abord vos modifications' : undefined} onClick={() => void run('hide', () => call(api.admin.articles[':id'].hide.$post({ param })))} className="h-11 text-sm font-medium text-ink underline-offset-4 hover:underline disabled:opacity-40">
            {busy === 'hide' ? 'Un instant…' : 'Retirer du site'}
          </button>
        )}
        {item.publishedAt && item.draft && (
          <Confirm label="Abandonner mes modifications" question="Revenir à la version publiée ?" verb="Abandonner" busy={!!busy} onConfirm={() => void run('drop', () => call(api.admin.articles[':id'].draft.$delete({ param })))} />
        )}
        <Remove label="Supprimer cet article" busy={!!busy} onRemove={() => void remove()} />
      </div>

      <div className={`sticky bottom-[max(0.5rem,env(safe-area-inset-bottom))] z-10 rounded-[20px] bg-night p-2 text-white shadow-window ${waiting || uploading || done || problem ? '' : 'hidden'}`}>
        {problem && <p role="alert" className="px-3 pb-2.5 pt-1.5 text-pretty text-sm font-medium text-[#FFB3AC]">{problem.message}</p>}
        <div className="flex flex-wrap items-center gap-2">
          <span role="status" className="min-h-[20px] min-w-0 flex-[1_1_96px] px-3 text-sm leading-tight text-white/70">
            {uploading ? 'Envoi de l’image…' : dirty ? 'Non enregistré' : waiting ? 'Pas en ligne' : done}
          </span>
          {waiting && (
            <>
              {dirty ? (
                <button type="button" aria-disabled={!!busy || uploading} onClick={() => void run('save', () => call(api.admin.articles[':id'].draft.$put({ param, json: form })))} className={`${barButton} bg-white/[0.12]`}>
                  {busy === 'save' ? 'Enregistrement…' : 'Enregistrer'}
                </button>
              ) : (
                <a href={`${preview}?apercu`} target="_blank" rel="noopener" className={`${barButton} flex items-center bg-white/[0.12]`}>Voir l’aperçu</a>
              )}
              <button type="button" aria-disabled={!!busy || uploading} onClick={() => void run('publish', () => call(api.admin.articles[':id'].publish.$post({ param, json: form })), 'C’est en ligne')} className={`${barButton} bg-white text-coal`}>
                {busy === 'publish' ? 'Publication…' : 'Publier'}
              </button>
            </>
          )}
        </div>
      </div>
    </article>
  )
}
