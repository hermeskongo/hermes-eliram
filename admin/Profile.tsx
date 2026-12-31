import { useEffect, useState, type FormEvent } from 'react'
import Availability from '../src/components/Availability'
import Button from '../src/ui/Button'
import { api, call, type Profil, type ProfilData } from './api'
import { uploadImage, uploadPdf } from './files'
import { useLeaveGuard } from './route'
import { Card, Failure, FileButton, Rows, Text, type TextProps } from './ui'
import { equal, History, problemOf, Sheet, statusOf, useVersions, type Problem, type Versions } from './versions'

/* Les parties du profil, pour dire en quoi une version diffère. */
const PARTS: [string, (keyof Profil)[]][] = [
  ['l’accueil', ['headline', 'intro']],
  ['les chiffres', ['statsTitle', 'statsText', 'projectsLabel', 'stats']],
  ['« Qui suis-je »', ['aboutTitle', 'about']],
  ['la photo', ['photo', 'photoX', 'photoY']],
  ['le CV', ['cvFr', 'cvEn']],
  ['les contacts', ['email', 'whatsapp', 'socials']],
]

const routes = api.admin.profile
/* Une ligne ajoutée puis laissée vide ne compte pas. */
const clean = (form: Profil): Profil => ({
  ...form,
  stats: form.stats.filter((s) => s.value.trim() || s.label.trim()),
  socials: form.socials.filter((s) => s.label.trim() || s.url.trim()),
})

export default function Profile() {
  const v = useVersions<Profil, ProfilData>(routes, clean)
  const { data, form } = v
  const [state, setState] = useState<ProfilData['availability']>() // la disponibilité en cours de modification
  useEffect(() => void (document.title = 'Profil — Espace privé'), [])
  useEffect(() => void (data && setState((s) => s ?? data.availability)), [data])
  useLeaveGuard(v.dirty || (!!data && !!state && !equal(state, data.availability)))

  return (
    <main className="mx-auto max-w-[1240px] px-3 pb-16 pt-8 sm:px-5 lg:pt-10">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-[2.25rem] font-medium leading-tight tracking-[-0.035em]">Profil</h1>
          <p className="mt-1 min-h-[24px] text-soft">{statusOf(v)}</p>
        </div>
        <Button tone="muted" icon="out" href="/" target="_blank" rel="noopener">Voir le site</Button>
      </div>
      {v.error && <Failure message={v.error} onRetry={() => void v.load()} />}
      {data && form && state && (
        <div className="mt-6 grid items-start gap-2 lg:grid-cols-[minmax(0,1fr)_minmax(0,380px)] lg:grid-rows-[auto_1fr] lg:gap-4">
          <div className="min-w-0 rounded-[24px] bg-muted p-2 lg:col-start-2 lg:row-start-1">
            <State saved={data.availability} form={state} setForm={setState} onDone={(fresh) => (v.refresh(fresh), setState(fresh.availability))} />
          </div>
          <div className="min-w-0 lg:col-start-1 lg:row-span-2 lg:row-start-1">
            <Content v={v} data={data} form={form} />
          </div>
          <div className="min-w-0 rounded-[24px] bg-muted p-2 lg:col-start-2 lg:row-start-2">
            <History data={data} parts={PARTS} busy={v.busy === 'restore'} locked={v.waiting} onRestore={v.restore} />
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

type TextKey = 'headline' | 'intro' | 'statsTitle' | 'statsText' | 'projectsLabel' | 'aboutTitle' | 'about' | 'email' | 'whatsapp'

function Content({ v, data, form }: { v: Versions<Profil, ProfilData>; data: ProfilData; form: Profil }) {
  const [upload, setUpload] = useState('') // ce qui est en cours d'envoi
  const { set, problem, setProblem } = v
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
    <Sheet v={v} label="Les textes du site" preview="/?apercu=profil" upload={!!upload}>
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
    </Sheet>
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
