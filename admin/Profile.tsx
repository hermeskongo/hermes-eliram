import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react'
import Availability from '../src/components/Availability'
import Button from '../src/ui/Button'
import { api, ApiError, call, messageOf, type Profil, type ProfilData } from './api'
import { longDate } from './dates'
import { uploadImage, uploadPdf } from './files'
import { useLeaveGuard } from './route'
import { barButton, Card, Failure, FileButton, Rows, Text, type TextProps } from './ui'

type Problem = { message: string; field?: string }
const problemOf = (e: unknown): Problem => ({ message: e instanceof Error && !(e instanceof ApiError) ? e.message : messageOf(e), field: e instanceof ApiError ? e.field : undefined })

/* Les parties du profil, pour dire en quoi une version diffère. */
const PARTS: [string, (keyof Profil)[]][] = [
  ['l’accueil', ['headline', 'intro']],
  ['les chiffres', ['statsTitle', 'statsText', 'projectsLabel', 'stats']],
  ['« Qui suis-je »', ['aboutTitle', 'about']],
  ['la photo', ['photo', 'photoX', 'photoY']],
  ['le CV', ['cvFr', 'cvEn']],
  ['les contacts', ['email', 'whatsapp', 'socials']],
]
const equal = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b)
const differences = (a: Profil, b: Profil) => PARTS.filter(([, keys]) => keys.some((k) => !equal(a[k], b[k]))).map(([part]) => part)

/* Une ligne ajoutée puis laissée vide ne compte pas. */
const clean = (form: Profil): Profil => ({
  ...form,
  stats: form.stats.filter((s) => s.value.trim() || s.label.trim()),
  socials: form.socials.filter((s) => s.label.trim() || s.url.trim()),
})

export default function Profile() {
  const [data, setData] = useState<ProfilData>()
  const [error, setError] = useState('')
  const [form, setForm] = useState<Profil>()
  const [state, setState] = useState<ProfilData['availability']>() // la disponibilité en cours de modification

  /* Montre ce que le serveur a gardé. `fields` : aussi dans les champs de la fiche. */
  const show = useCallback((fresh: ProfilData, fields: boolean) => {
    setData(fresh)
    if (fields) setForm(fresh.draft ?? fresh.live.content)
  }, [])
  const load = useCallback(async () => {
    try {
      const fresh = await call(api.admin.profile.$get())
      show(fresh, true)
      setState(fresh.availability)
      setError('')
    } catch (e) {
      setError(messageOf(e))
    }
  }, [show])
  useEffect(() => {
    document.title = 'Profil — Espace privé'
    void load()
  }, [load])

  const dirty = !!data && !!form && !equal(clean(form), data.draft ?? data.live.content)
  useLeaveGuard(dirty || (!!data && !equal(state, data.availability)))

  return (
    <main className="mx-auto max-w-[1240px] px-3 pb-16 pt-8 sm:px-5 lg:pt-10">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-[2.25rem] font-medium leading-tight tracking-[-0.035em]">Profil</h1>
          <p className="mt-1 min-h-[24px] text-soft">{data && (data.draft || dirty ? 'Des modifications attendent d’être publiées' : 'En ligne, à jour')}</p>
        </div>
        <Button tone="muted" icon="out" href="/" target="_blank" rel="noopener">Voir le site</Button>
      </div>
      {error && <Failure message={error} onRetry={() => void load()} />}
      {data && form && state && (
        <div className="mt-6 grid items-start gap-2 lg:grid-cols-[minmax(0,1fr)_minmax(0,380px)] lg:grid-rows-[auto_1fr] lg:gap-4">
          <div className="min-w-0 rounded-[24px] bg-muted p-2 lg:col-start-2 lg:row-start-1">
            <State saved={data.availability} form={state} setForm={setState} onDone={(fresh) => (show(fresh, false), setState(fresh.availability))} />
          </div>
          <div className="min-w-0 lg:col-start-1 lg:row-span-2 lg:row-start-1">
            <Content data={data} form={form} dirty={dirty} setForm={setForm} onDone={(fresh) => show(fresh, true)} />
          </div>
          <div className="min-w-0 rounded-[24px] bg-muted p-2 lg:col-start-2 lg:row-start-2">
            <History data={data} locked={dirty || !!data.draft} onDone={(fresh) => show(fresh, true)} />
          </div>
        </div>
      )}
    </main>
  )
}

/* Disponible ou occupé. À part du reste : s'applique tout de suite, sans brouillon. */
function State({ saved, form, setForm, onDone }: { saved: ProfilData['availability']; form: ProfilData['availability']; setForm: (form: ProfilData['availability']) => void; onDone: (fresh: ProfilData) => void }) {
  const [busy, setBusy] = useState(false)
  const [done, setDone] = useState(false)
  const [problem, setProblem] = useState<Problem | null>(null)
  const key = form.available ? 'availableNote' : 'busyNote'
  const dirty = !equal(form, saved)
  const set = (part: Partial<typeof form>) => {
    setDone(false)
    setProblem(null)
    setForm({ ...form, ...part })
  }
  const submit = async (e: FormEvent) => {
    e.preventDefault()
    if (busy || !dirty) return
    setBusy(true)
    setProblem(null)
    try {
      onDone(await call(api.admin.profile.availability.$put({ json: form })))
      setDone(true)
    } catch (e) {
      setProblem(problemOf(e))
    } finally {
      setBusy(false)
    }
  }
  return (
    <Card title="Disponibilité">
      <form onSubmit={(e) => void submit(e)} className="space-y-5">
        <fieldset className="grid grid-cols-2 gap-1 rounded-full bg-muted p-1">
          <legend className="sr-only">Votre disponibilité</legend>
          {([true, false] as const).map((value) => (
            <label key={String(value)} className={`flex h-10 cursor-pointer items-center justify-center rounded-full text-sm font-medium transition-colors duration-200 focus-within:ring-2 focus-within:ring-accent ${form.available === value ? 'bg-card shadow-tile' : 'text-soft hover:text-ink'}`}>
              <input type="radio" name="available" checked={form.available === value} onChange={() => set({ available: value })} className="sr-only" />
              {value ? 'Disponible' : 'Occupé'}
            </label>
          ))}
        </fieldset>
        <Text
          name={key}
          label="La phrase à côté"
          max={60}
          value={form[key]}
          onChange={(v) => set({ [key]: v })}
          placeholder={form.available ? 'Missions et collaborations' : 'Disponible à partir de mars'}
          error={problem?.message}
        />
        {form[key].trim() && (
          <div>
            <p className="mb-2 text-sm text-soft">{form.available ? 'En haut de l’accueil :' : 'En haut de l’accueil et au-dessus du formulaire, qui reste ouvert :'}</p>
            <Availability available={form.available} note={form[key]} className="max-w-full" />
          </div>
        )}
        <div className="flex min-h-[44px] items-center gap-4">
          <Button as="button" type="submit" icon="" aria-disabled={!dirty || busy} className="aria-disabled:cursor-default aria-disabled:opacity-40">{busy ? 'Un instant…' : 'Mettre à jour le site'}</Button>
          <span role="status" className="text-sm text-soft">{done && !dirty ? 'C’est en ligne' : ''}</span>
        </div>
      </form>
    </Card>
  )
}

type ContentProps = { data: ProfilData; form: Profil; dirty: boolean; setForm: (change: (form: Profil | undefined) => Profil | undefined) => void; onDone: (fresh: ProfilData) => void }
type TextKey = 'headline' | 'intro' | 'statsTitle' | 'statsText' | 'projectsLabel' | 'aboutTitle' | 'about' | 'email' | 'whatsapp'

function Content({ data, form, dirty, setForm, onDone }: ContentProps) {
  const [busy, setBusy] = useState<'' | 'save' | 'publish' | 'drop'>('')
  const [upload, setUpload] = useState('') // ce qui est en cours d'envoi
  const [problem, setProblem] = useState<Problem | null>(null)
  const [done, setDone] = useState('')
  const [asking, setAsking] = useState(false)
  const root = useRef<HTMLElement>(null)
  const waiting = dirty || !!data.draft

  const set = (part: Partial<Profil>) => {
    setDone('')
    setForm((f) => f && { ...f, ...part })
    setProblem((p) => (p?.field && p.field.split('.')[0]! in part ? null : p))
  }
  const run = async (what: typeof busy, action: () => Promise<ProfilData>, message: string) => {
    if (busy || upload) return
    setBusy(what)
    setProblem(null)
    try {
      onDone(await action())
      setDone(message)
      setAsking(false)
    } catch (e) {
      const found = problemOf(e)
      setProblem(found)
      if (found.field) root.current?.querySelector<HTMLElement>(`[name="${CSS.escape(found.field)}"]`)?.focus()
    } finally {
      setBusy('')
    }
  }
  const send = async (what: string, action: () => Promise<Partial<Profil>>) => {
    if (upload) return
    setUpload(what)
    setProblem(null)
    try {
      set(await action())
    } catch (e) {
      setProblem(problemOf(e))
    } finally {
      setUpload('')
    }
  }

  const text = (name: TextKey, label: string, options: Partial<TextProps> = {}) => (
    <Text name={name} label={label} value={form[name]} onChange={(v) => set({ [name]: v })} error={problem?.field === name ? problem.message : undefined} {...options} />
  )

  return (
    <article ref={root} aria-label="Les textes du site" className="rounded-[24px] bg-muted p-2">
      <div className="space-y-2">
        <Card title="L’accueil">
          {text('headline', 'La grande phrase', { max: 120, rows: 3, hint: 'Une ligne ici, une ligne sur le site.' })}
          {text('intro', 'Le texte en dessous', { max: 300, rows: 3 })}
        </Card>

        <Card title="Les chiffres" text="Seulement des faits vérifiables.">
          {text('statsTitle', 'Titre', { max: 80 })}
          {text('statsText', 'Texte', { max: 240, rows: 2 })}
          {text('projectsLabel', 'À côté du nombre de projets', { max: 80, hint: 'Le nombre se compte tout seul : les projets en ligne. Laissé vide, il n’apparaît pas.' })}
          <Rows
            name="stats"
            legend="Les autres chiffres"
            one="chiffre"
            max={5}
            columns={[{ key: 'value', label: 'Chiffre', placeholder: '5/5', max: 8 }, { key: 'label', label: 'Ce qu’il compte', placeholder: 'sur Upwork', max: 80 }]}
            items={form.stats}
            wrong={problem?.field}
            onChange={(stats) => set({ stats })}
          />
        </Card>

        <Card title="Qui suis-je">
          {text('aboutTitle', 'Titre', { max: 80 })}
          {text('about', 'Présentation', { max: 3000, rows: 6, hint: 'Une ligne vide sépare deux paragraphes.' })}
          <Photo form={form} set={set} busy={upload === 'photo'} onFile={(file) => void send('photo', async () => ({ photo: (await uploadImage(file)).src, photoX: 50, photoY: 50 }))} />
        </Card>

        <Card title="CV" text="L’adresse d’un CV ne change jamais : un lien déjà envoyé ouvre toujours le dernier.">
          <Pdf lang="fr" file={form.cvFr} live={data.live.content.cvFr} busy={upload === 'cvFr'} onFile={(file) => void send('cvFr', async () => ({ cvFr: await uploadPdf(file) }))} />
          <Pdf lang="en" file={form.cvEn} live={data.live.content.cvEn} busy={upload === 'cvEn'} onFile={(file) => void send('cvEn', async () => ({ cvEn: await uploadPdf(file) }))} onRemove={() => set({ cvEn: '' })} />
        </Card>

        <Card title="Contacts">
          <div className="grid gap-5 sm:grid-cols-2">
            {text('email', 'E-mail', { max: 160 })}
            {text('whatsapp', 'WhatsApp', { max: 30, hint: 'Avec l’indicatif : +226 …' })}
          </div>
          <Rows
            name="socials"
            legend="Réseaux et profils"
            one="réseau"
            max={8}
            columns={[{ key: 'label', label: 'Nom', placeholder: 'LinkedIn', max: 30 }, { key: 'url', label: 'Adresse', placeholder: 'https://', max: 500, url: true }]}
            items={form.socials}
            wrong={problem?.field}
            onChange={(socials) => set({ socials })}
          />
        </Card>
      </div>

      {waiting && (
        <div className="flex min-h-[44px] flex-wrap items-center gap-x-5 gap-y-2 px-3 pb-3 pt-5 sm:px-5">
          {asking ? (
            <>
              <span className="text-sm font-medium">Revenir aux textes en ligne ?</span>
              <span className="flex gap-2">
                <button type="button" disabled={!!busy} onClick={() => void run('drop', () => call(api.admin.profile.draft.$delete()), '')} className="h-11 rounded-full bg-danger px-5 text-sm font-medium text-white dark:text-coal">Abandonner</button>
                <Button as="button" type="button" tone="white" icon="" autoFocus onClick={() => setAsking(false)}>Annuler</Button>
              </span>
            </>
          ) : (
            <button type="button" onClick={() => setAsking(true)} className="h-11 text-sm font-medium text-danger underline-offset-4 hover:underline">Abandonner mes modifications</button>
          )}
        </div>
      )}

      <div className={`sticky bottom-[max(0.5rem,env(safe-area-inset-bottom))] z-10 mt-2 rounded-[20px] bg-night p-2 text-white shadow-window ${waiting || upload || done || problem ? '' : 'hidden'}`}>
        {problem && <p role="alert" className="px-3 pb-2.5 pt-1.5 text-pretty text-sm font-medium text-[#FFB3AC]">{problem.message}</p>}
        <div className="flex flex-wrap items-center gap-2">
          <span role="status" className="min-h-[20px] min-w-0 flex-[1_1_96px] px-3 text-sm leading-tight text-white/70">
            {upload ? 'Envoi du fichier…' : dirty ? 'Non enregistré' : data.draft ? 'Pas encore en ligne' : done}
          </span>
          {waiting && (
            <>
              {dirty ? (
                <button type="button" aria-disabled={!!busy || !!upload} onClick={() => void run('save', () => call(api.admin.profile.draft.$put({ json: clean(form) })), '')} className={`${barButton} bg-white/[0.12]`}>
                  {busy === 'save' ? 'Enregistrement…' : 'Enregistrer'}
                </button>
              ) : (
                <a href="/?apercu" target="_blank" rel="noopener" className={`${barButton} flex items-center bg-white/[0.12]`}>Voir l’aperçu</a>
              )}
              <button type="button" aria-disabled={!!busy || !!upload} onClick={() => void run('publish', () => call(api.admin.profile.publish.$post({ json: clean(form) })), 'C’est en ligne')} className={`${barButton} bg-white text-coal`}>
                {busy === 'publish' ? 'Publication…' : 'Publier'}
              </button>
            </>
          )}
        </div>
      </div>
    </article>
  )
}

function Photo({ form, set, busy, onFile }: { form: Profil; set: (part: Partial<Profil>) => void; busy: boolean; onFile: (file: File) => void }) {
  const slider = (key: 'photoX' | 'photoY', label: string) => (
    <label className="block text-sm">
      <span className="font-medium">{label}</span>
      <input type="range" name={key} min={0} max={100} value={form[key]} onChange={(e) => set({ [key]: Number(e.target.value) })} className="mt-1 block h-9 w-full cursor-pointer accent-accent" />
    </label>
  )
  return (
    <div>
      <p className="mb-2 text-sm font-medium">Photo</p>
      <div className="flex flex-wrap items-center gap-x-6 gap-y-4">
        <div className="relative aspect-[4/5] w-[180px] shrink-0 overflow-hidden rounded-2xl bg-line">
          <img src={form.photo} alt="" className={`absolute inset-0 h-full w-full object-cover transition-opacity duration-200 ${busy ? 'opacity-40' : ''}`} style={{ objectPosition: `${form.photoX}% ${form.photoY}%` }} />
        </div>
        <div className="min-w-[180px] flex-1 space-y-3">
          <FileButton label="Changer la photo" onFiles={([file]) => file && onFile(file)} />
          {slider('photoY', 'Cadrage : haut ou bas')}
          {slider('photoX', 'Cadrage : gauche ou droite')}
        </div>
      </div>
      <p className="mt-2.5 text-pretty text-sm text-soft">En hauteur de préférence. Sur ordinateur, le cadre est un peu plus large.</p>
    </div>
  )
}

function Pdf({ lang, file, live, busy, onFile, onRemove }: { lang: 'fr' | 'en'; file: string; live: string; busy: boolean; onFile: (file: File) => void; onRemove?: () => void }) {
  const present = lang === 'fr' || !!file
  const status = busy ? 'Envoi…' : file !== live ? (file ? 'Nouveau fichier, pas encore en ligne' : 'Retiré à la prochaine publication') : present ? 'En ligne' : 'Aucun : le bouton n’apparaît pas sur le site'
  return (
    <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-3 rounded-2xl bg-muted p-4">
      <div className="min-w-0">
        <p className="font-medium">{lang === 'fr' ? 'En français' : 'En anglais'}</p>
        <p role="status" className="mt-0.5 text-sm text-soft">{status}</p>
      </div>
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        {present && !busy && (
          <a href={file ? `/api/admin/documents/${file}` : '/cv/CV-Hermes-KONGO.pdf'} target="_blank" rel="noopener" className="flex h-11 items-center text-sm font-medium text-accentink underline-offset-4 hover:underline">Ouvrir</a>
        )}
        {onRemove && file && !busy && <button type="button" onClick={onRemove} className="h-11 text-sm font-medium text-danger underline-offset-4 hover:underline">Retirer</button>}
        <span className="[&>label]:bg-card [&>label]:hover:bg-line">
          <FileButton accept="application/pdf" label={present ? 'Remplacer' : 'Ajouter'} onFiles={([chosen]) => chosen && onFile(chosen)} />
        </span>
      </div>
    </div>
  )
}

function History({ data, locked, onDone }: { data: ProfilData; locked: boolean; onDone: (fresh: ProfilData) => void }) {
  const [busy, setBusy] = useState(0)
  const [error, setError] = useState('')
  const restore = async (id: number) => {
    if (busy) return
    setBusy(id)
    setError('')
    try {
      onDone(await call(api.admin.profile.versions[':id'].restore.$post({ param: { id: String(id) } })))
    } catch (e) {
      setError(messageOf(e))
    } finally {
      setBusy(0)
    }
  }
  return (
    <Card title="Versions précédentes" text={`En ligne depuis ${longDate(data.live.publishedAt)}.`}>
      {error && <p role="alert" className="text-sm font-medium text-danger">{error}</p>}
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
                  <button type="button" disabled={!!busy} onClick={() => void restore(v.id)} className="mt-1 h-11 text-sm font-medium text-accentink underline-offset-4 hover:underline">
                    {busy === v.id ? 'Un instant…' : 'Remettre en ligne'}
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
