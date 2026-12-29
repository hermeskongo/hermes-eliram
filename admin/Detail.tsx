import { useCallback, useEffect, useRef, useState } from 'react'
import { WhatsAppGlyph } from '../src/components/WhatsApp'
import Button from '../src/ui/Button'
import Icon from '../src/ui/icons'
import { api, call, messageOf, type Demande, type Status } from './api'
import { replyTo } from './contact'
import { longDate } from './dates'
import { STATUS } from './status'
import { field } from './ui'

type Props = { item: Demande; onChange: (item: Demande) => void; onRemove: () => void }

export default function Detail({ item, onChange, onRemove }: Props) {
  const [error, setError] = useState('')
  const [asking, setAsking] = useState(false)
  const reply = replyTo(item)
  const param = { id: String(item.id) }

  const setStatus = async (status: Status) => {
    setError('')
    try {
      onChange((await call(api.admin.requests[':id'].$patch({ param, json: { status } }))).item)
    } catch (e) {
      setError(messageOf(e))
    }
  }
  const remove = async () => {
    setError('')
    try {
      await call(api.admin.requests[':id'].$delete({ param }))
      onRemove()
    } catch (e) {
      setError(messageOf(e))
    }
  }

  return (
    <article className="rounded-[24px] bg-muted p-2">
      <div className="rounded-[18px] bg-card p-5 shadow-tile sm:p-7">
        <p className="text-sm text-soft">
          <time dateTime={item.createdAt} className="inline-block first-letter:uppercase">{longDate(item.createdAt)}</time>
        </p>
        <h2 className="mt-1 break-words text-[1.75rem] font-medium leading-tight tracking-[-0.03em]">{item.name}</h2>
        {item.company && <p className="mt-0.5 break-words text-soft">{item.company}</p>}

        <div className="mt-5 flex flex-wrap gap-2">
          {reply.whatsapp && (
            <Button href={reply.whatsapp} target="_blank" rel="noreferrer" icon="">
              <WhatsAppGlyph className="h-4 w-4" /> Répondre sur WhatsApp
            </Button>
          )}
          {reply.mail && (
            <Button href={reply.mail} icon="">
              <Icon name="mail" /> Répondre par e-mail
            </Button>
          )}
          {reply.phone && <Button href={reply.phone} tone={reply.whatsapp ? 'muted' : 'dark'} icon="">Appeler</Button>}
          <Copy text={item.contact} />
        </div>

        <dl className="mt-7 grid gap-x-6 gap-y-4 text-[15px] sm:grid-cols-2">
          <Fact label="Contact">{item.contact}</Fact>
          <Fact label="Projet">{item.type}</Fact>
          {item.delay && <Fact label="Délai">{item.delay}</Fact>}
        </dl>

        <h3 className="mt-6 text-sm text-soft">Message</h3>
        <p className={`mt-1 whitespace-pre-wrap break-words leading-relaxed ${item.message ? '' : 'text-soft'}`}>{item.message || 'Aucun message.'}</p>
      </div>

      <div className="p-3 pt-5 sm:p-5">
        <fieldset>
          <legend className="mb-2 text-sm font-medium">Statut</legend>
          <div className="flex flex-wrap gap-1.5">
            {STATUS.map((s) => (
              <label key={s.id} className="cursor-pointer">
                <input type="radio" name="status" value={s.id} checked={item.status === s.id} onChange={() => void setStatus(s.id)} className="peer sr-only" />
                <span className="inline-flex h-10 items-center gap-2 rounded-full bg-card px-4 text-sm text-ink/80 ring-1 ring-ink/[0.06] transition-colors duration-200 hover:bg-line peer-checked:bg-ink peer-checked:text-onink peer-focus-visible:ring-2 peer-focus-visible:ring-accent">
                  <span aria-hidden="true" className={`h-2 w-2 rounded-full ${s.dot}`} />
                  {s.label}
                </span>
              </label>
            ))}
          </div>
        </fieldset>
        <Notes item={item} onChange={onChange} />
        {error && <p role="alert" className="mt-3 text-sm font-medium text-danger">{error}</p>}
        <div className="mt-5 flex min-h-[44px] flex-wrap items-center gap-2">
          {asking ? (
            <>
              <span className="mr-1 text-sm font-medium">Supprimer définitivement ?</span>
              <button type="button" onClick={() => void remove()} className="h-11 rounded-full bg-danger px-5 text-sm font-medium text-white dark:text-coal">Supprimer</button>
              <Button as="button" type="button" tone="white" icon="" autoFocus onClick={() => setAsking(false)}>Annuler</Button>
            </>
          ) : (
            <button type="button" onClick={() => setAsking(true)} className="h-11 text-sm font-medium text-danger underline-offset-4 hover:underline">Supprimer cette demande</button>
          )}
        </div>
      </div>
    </article>
  )
}

const Fact = ({ label, children }: { label: string; children: string }) => (
  <div className="min-w-0">
    <dt className="text-sm text-soft">{label}</dt>
    <dd className="mt-0.5 break-words">{children}</dd>
  </div>
)

function Copy({ text }: { text: string }) {
  const [done, setDone] = useState(false)
  useEffect(() => {
    if (!done) return
    const t = setTimeout(() => setDone(false), 1800)
    return () => clearTimeout(t)
  }, [done])
  if (!navigator.clipboard) return null // page ouverte sans https, en local sur le téléphone
  return (
    <Button as="button" type="button" tone="muted" icon="" onClick={() => navigator.clipboard.writeText(text).then(() => setDone(true), () => {})}>
      {done ? 'Copié' : 'Copier'}
    </Button>
  )
}

/* Les notes s'enregistrent toutes seules, un instant après la frappe, et aussi en
   quittant la demande ou la page. */
function Notes({ item, onChange }: Pick<Props, 'item' | 'onChange'>) {
  const [text, setText] = useState(item.notes)
  const [state, setState] = useState<'' | 'saving' | 'saved' | { error: string }>('')
  const latest = useRef(item.notes)
  const saved = useRef(item.notes)
  const notify = useRef(onChange)
  notify.current = onChange
  const { id } = item

  const save = useCallback(async () => {
    const notes = latest.current
    if (notes === saved.current) return
    const before = saved.current
    saved.current = notes
    setState('saving')
    try {
      const { item } = await call(api.admin.requests[':id'].$patch({ param: { id: String(id) }, json: { notes } }, { init: { keepalive: true } }))
      setState('saved')
      notify.current(item)
    } catch (e) {
      if (saved.current === notes) saved.current = before // pour que « Réessayer » renvoie bien
      setState({ error: messageOf(e) })
    }
  }, [id])

  useEffect(() => {
    if (text === saved.current) return
    const t = setTimeout(() => void save(), 700)
    return () => clearTimeout(t)
  }, [text, save])
  useEffect(() => {
    const flush = () => void save()
    addEventListener('pagehide', flush)
    return () => {
      removeEventListener('pagehide', flush)
      flush()
    }
  }, [save])

  return (
    <div className="mt-6">
      <div className="mb-2 flex items-baseline justify-between gap-3 text-sm">
        <label htmlFor="notes" className="font-medium">Mes notes</label>
        <span role="status" className="text-right text-soft">
          {state === 'saving' && 'Enregistrement…'}
          {state === 'saved' && 'Enregistré'}
          {typeof state === 'object' && (
            <span className="font-medium text-danger">
              Non enregistré. <button type="button" onClick={() => void save()} className="underline underline-offset-4">Réessayer</button>
            </span>
          )}
        </span>
      </div>
      <textarea
        id="notes"
        rows={4}
        maxLength={4000}
        value={text}
        onChange={(e) => {
          latest.current = e.target.value
          setText(e.target.value)
        }}
        placeholder="Visible par vous seul."
        className={`${field} resize-y !bg-card py-3 leading-relaxed`}
      />
    </div>
  )
}
