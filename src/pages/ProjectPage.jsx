import { useEffect } from 'react'
import Cover from '../components/Cover'
import Reveal from '../components/Reveal'
import ReviewCard from '../components/ReviewCard'
import { Wrap } from '../components/Section'
import { projectUrl, useData } from '../data'
import { chooseProject } from '../motion/contactDraft'
import { card } from '../sections/Testimonials'
import Button from '../ui/Button'
import Icon from '../ui/icons'

/* La page d'un projet : ce que c'est, puis le besoin, le travail, le resultat.
   Une partie vide n'apparait pas. */
export default function ProjectPage({ slug }) {
  const { data, error, retry } = useData(`/api/projects/${slug}`, 'project')
  const p = data?.project
  useEffect(() => {
    if (p) document.title = `${p.name} — Hermès Kongo`
  }, [p])

  if (error) return <Empty title="Ce projet n’a pas pu s’afficher." action={<Button as="button" type="button" icon={null} onClick={retry}>Réessayer</Button>} />
  if (!data) return <div className="min-h-screen" />
  if (!p) return <Empty title="Ce projet n’existe pas, ou plus." action={<Button href="/#work">Voir les projets</Button>} />
  return <Page p={p} next={data.next} draft={data.draft} reviews={data.reviews} />
}

const Empty = ({ title, action }) => (
  <div className="flex min-h-[70vh] flex-col items-center justify-center gap-6 px-5 pt-24 text-center">
    <h1 className="text-balance text-3xl font-medium tracking-[-0.03em]">{title}</h1>
    {action}
  </div>
)

function Page({ p, next, draft, reviews }) {
  const facts = [
    ['Contexte', p.context],
    ['Mon rôle', p.role],
    ['Durée', p.duration],
    ['État', p.stage],
    ['Année', p.year],
  ].filter(([, v]) => v)
  return (
    <article id="projet" className="scroll-mt-20">
      <Wrap className="pt-28 sm:pt-36">
        {draft && (
          <p className="mb-6 w-fit rounded-full bg-accentsoft px-4 py-2.5 text-sm font-medium leading-snug text-accentink">Brouillon : cette page n’est visible que par vous.</p>
        )}
        <a href="/#work" className="appear -ml-1 inline-flex min-h-[44px] items-center gap-1.5 text-[15px] text-soft transition-colors duration-200 hover:text-ink">
          <Icon name="chevron" className="h-4 w-4 rotate-180" /> Tous les projets
        </a>
        <div className="mt-4 grid gap-x-16 gap-y-6 lg:mt-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:items-end">
          <div className="appear min-w-0" style={{ animationDelay: '60ms' }}>
            {(p.category || p.badge) && <p className="text-[15px] text-soft">{[p.category, p.badge].filter(Boolean).join(' · ')}</p>}
            <h1 className="mt-3 break-words text-[clamp(2.75rem,7vw,5rem)] font-medium leading-[0.98] tracking-[-0.045em]">{p.name}</h1>
          </div>
          <div className="appear min-w-0" style={{ animationDelay: '140ms' }}>
            <p className="text-pretty text-lg leading-relaxed text-ink/80 sm:text-xl sm:leading-[1.5]">{p.pitch}</p>
            <div className="mt-6 flex flex-wrap gap-2">
              {p.similar && <Button href="#contact" onClick={() => chooseProject(p.similar, p.name)}>Le même pour moi</Button>}
              {p.links.map((l) =>
                l.url.startsWith('#') ? (
                  <Button key={l.label + l.url} tone="muted" href={l.url === '#avis' && reviews.length ? l.url : `/${l.url}`}>{l.label}</Button>
                ) : (
                  <Button key={l.label + l.url} tone="muted" icon="out" href={l.url} target="_blank" rel="noreferrer">{l.label}</Button>
                )
              )}
            </div>
          </div>
        </div>
      </Wrap>

      <Wrap className="mt-10 sm:mt-14">
        <div className="appear relative overflow-hidden rounded-[28px] bg-muted p-2.5 sm:p-10 lg:rounded-[32px] lg:px-24 lg:py-16" style={{ animationDelay: '220ms' }}>
          <div aria-hidden="true" className="paper-grid absolute inset-0" />
          <div className="relative mx-auto max-w-[900px] overflow-hidden rounded-[20px] shadow-window ring-1 ring-ink/[0.06]"><Cover p={p} eager /></div>
        </div>
      </Wrap>

      <Wrap className="grid gap-x-16 gap-y-12 pb-24 pt-14 sm:pb-28 sm:pt-20 lg:grid-cols-[minmax(0,4fr)_minmax(0,8fr)]">
        <aside className="min-w-0">
          <div className="lg:sticky lg:top-28">
            {facts.length > 0 && (
              <dl className="grid grid-cols-2 gap-5 lg:grid-cols-1">
                {facts.map(([label, value]) => (
                  <div key={label} className="min-w-0">
                    <dt className="text-sm text-soft">{label}</dt>
                    <dd className="mt-0.5 text-pretty break-words font-medium">{value}</dd>
                  </div>
                ))}
              </dl>
            )}
            {p.tags.length > 0 && (
              <>
                <h2 className={`text-sm text-soft ${facts.length ? 'mt-7' : ''}`}>Outils</h2>
                <ul className="mt-2.5 flex flex-wrap gap-1.5">
                  {p.tags.map((t) => (
                    <li key={t} className="rounded-full bg-muted px-3 py-2 text-[13px] leading-none">{t}</li>
                  ))}
                </ul>
              </>
            )}
          </div>
        </aside>
        <div className="flex min-w-0 max-w-[720px] flex-col gap-12">
          <Part title="Le besoin" text={p.need} />
          <Part title="Ce que j’ai fait" text={p.work}>
            {p.points.length > 0 && (
              <ul className="mt-7 grid gap-3 rounded-[22px] bg-muted p-5 leading-snug sm:p-6">
                {p.points.map((t) => (
                  <li key={t} className="flex gap-3">
                    <Icon name="check" className="mt-0.5 h-4 w-4 text-accent" width={2} />
                    {t}
                  </li>
                ))}
              </ul>
            )}
          </Part>
          <Part title="Le résultat" text={p.result} />
          <Part title="Ma participation" text={p.part} />
          {p.install && (
            <Part title="L’essayer">
              <p className="mt-4 w-fit max-w-full overflow-x-auto rounded-xl bg-night px-4 py-3 font-mono text-[13px] text-white">
                <span className="select-none text-white/50">$ </span>
                <span className="select-all whitespace-nowrap">{p.install}</span>
              </p>
            </Part>
          )}
        </div>
      </Wrap>

      {p.shots.length > 0 && <Shots items={p.shots} name={p.name} />}

      {reviews.length > 0 && (
        <section id="avis" className="pb-24 sm:pb-28">
          <Wrap>
            <h2 className="text-2xl font-medium leading-tight tracking-[-0.03em] sm:text-[1.75rem]">{reviews.length > 1 ? 'Ce que disent les clients' : 'Ce que dit le client'}</h2>
            <ul className={`mt-6 grid gap-4 lg:gap-5 ${reviews.length > 1 ? 'md:grid-cols-2' : ''}`}>
              {reviews.map((r) => (
                <Reveal as="li" key={r.author + r.quote} className={card}><ReviewCard t={r} showProject={false} /></Reveal>
              ))}
            </ul>
          </Wrap>
        </section>
      )}

      {next && (
        <Wrap className="pb-24 sm:pb-32">
          <Reveal>
            <a href={projectUrl(next)} className="group grid items-center gap-2 rounded-[28px] bg-muted p-2.5 sm:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] lg:rounded-[32px] lg:p-3">
              <span className="block overflow-hidden rounded-[20px] sm:order-last lg:rounded-[22px]">
                <Cover p={next} className="transition-transform duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.03]" />
              </span>
              <span className="block min-w-0 px-4 py-6 sm:px-6 lg:px-10">
                <span className="text-sm text-soft">Projet suivant</span>
                <span className="mt-2 flex items-center gap-3">
                  <span className="min-w-0 break-words text-[clamp(1.75rem,3.4vw,2.75rem)] font-medium leading-[1.08] tracking-[-0.035em]">{next.name}</span>
                  <Icon name="arrow" className="h-6 w-6 text-soft transition-transform duration-300 group-hover:translate-x-1" />
                </span>
                <span className="mt-3 line-clamp-3 max-w-[420px] text-pretty text-[15px] leading-relaxed text-soft">{next.pitch}</span>
              </span>
            </a>
          </Reveal>
        </Wrap>
      )}
    </article>
  )
}

function Part({ title, text, children }) {
  if (!text && !children) return null
  return (
    <section>
      <h2 className="text-2xl font-medium leading-tight tracking-[-0.03em] sm:text-[1.75rem]">{title}</h2>
      {text && <p className="mt-4 whitespace-pre-line text-pretty text-[17px] leading-[1.7] text-ink/75">{text}</p>}
      {children}
    </section>
  )
}

/* Les captures, cote a cote : la meme hauteur pour un telephone et un ecran large.
   Une seule capture large prend toute la place. */
function Shots({ items, name }) {
  const alone = items.length === 1 && items[0].w > items[0].h
  return (
    <section aria-label="Captures" className="pb-24 sm:pb-28">
      <Wrap>
        <ul className={alone ? '' : 'no-scrollbar -mx-5 flex snap-x snap-proximity gap-3 overflow-x-auto px-5 sm:-mx-8 sm:gap-4 sm:px-8 lg:-mx-10 lg:px-10'} style={{ scrollPaddingLeft: '1.25rem' }}>
          {items.map((s) => (
            <li key={s.src} className={alone ? '' : 'shrink-0 snap-start'} style={alone ? undefined : { width: `min(84vw, calc(clamp(260px, 60vw, 520px) * ${s.w / s.h}))` }}>
              <div className="relative overflow-hidden rounded-[20px] bg-muted ring-1 ring-ink/[0.06] sm:rounded-[24px]" style={{ aspectRatio: `${s.w} / ${s.h}` }}>
                <img src={s.src} alt={s.alt || `Capture de ${name}`} loading="lazy" decoding="async" className="absolute inset-0 h-full w-full object-cover" />
              </div>
              {s.alt && <p className="mt-3 text-pretty text-sm text-soft">{s.alt}</p>}
            </li>
          ))}
        </ul>
      </Wrap>
    </section>
  )
}
