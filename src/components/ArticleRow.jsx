import { content } from '../content'
import { articleUrl } from '../data'
import Icon from '../ui/icons'

const day = new Intl.DateTimeFormat('fr-FR', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' })

/* « Conseils · 30 déc. 2026 · 4 min de lecture », sur une seule ligne meme au telephone. */
export function Facts({ a, className = '' }) {
  return (
    <span className={`flex flex-wrap gap-x-2 text-sm text-soft ${className}`}>
      <span>{content.articles.topics[a.topic]}</span>
      {a.date && <span><span aria-hidden="true" className="mr-2">·</span><time dateTime={a.date}>{day.format(new Date(a.date))}</time></span>}
      <span><span aria-hidden="true" className="mr-2">·</span>{a.minutes}&nbsp;min<span className="max-[420px]:sr-only"> de lecture</span></span>
    </span>
  )
}

/* Un article dans une liste. Sans image, le texte prend toute la place. */
export default function ArticleRow({ a, as: Title = 'h3' }) {
  return (
    <a href={articleUrl(a)} className={`group grid gap-2 rounded-[28px] bg-muted p-2.5 sm:items-center lg:rounded-[32px] ${a.cover ? 'sm:grid-cols-[minmax(0,1fr)_minmax(0,300px)]' : ''}`}>
      <span className="block min-w-0 px-4 pb-6 pt-5 sm:px-6 sm:py-7 lg:px-8">
        <Facts a={a} />
        <Title className="mt-3 text-balance break-words text-[1.5rem] font-medium leading-[1.18] tracking-[-0.03em] sm:text-[1.75rem]">{a.title}</Title>
        <span className="mt-2.5 block max-w-[620px] text-pretty break-words text-[15px] leading-relaxed text-soft sm:text-base sm:leading-relaxed">{a.summary}</span>
        <span className="mt-5 inline-flex items-center gap-2 text-sm font-medium">
          Lire l’article
          <Icon name="arrow" className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-1" />
        </span>
      </span>
      {a.cover && (
        <span className="relative order-first block aspect-[16/10] overflow-hidden rounded-[20px] bg-line sm:order-last sm:aspect-[4/3] lg:rounded-[22px]">
          <img src={a.cover} alt="" loading="lazy" decoding="async" className="absolute inset-0 h-full w-full object-cover transition-transform duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.03]" />
        </span>
      )}
    </a>
  )
}
