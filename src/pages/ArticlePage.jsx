import { useEffect } from 'react'
import ArticleRow, { Facts } from '../components/ArticleRow'
import Empty from '../components/Empty'
import Prose, { proseText } from '../components/Prose'
import { Wrap } from '../components/Section'
import { content } from '../content'
import { useData } from '../data'
import Button from '../ui/Button'
import Icon from '../ui/icons'

/* La page d'un article. « ?apercu », en etant connecte : la version pas encore en ligne. */
export default function ArticlePage({ slug }) {
  const { data, error, retry } = useData(`/api/articles/${slug}${location.search}`, 'article')
  const a = data?.article
  useEffect(() => {
    if (a) document.title = `${a.title} — Hermès Kongo`
  }, [a])

  if (error) return <Empty title="Cet article n’a pas pu s’afficher." action={<Button as="button" type="button" icon={null} onClick={retry}>Réessayer</Button>} />
  if (!data) return <div className="min-h-screen" />
  if (!a) return <Empty title="Cet article n’existe pas, ou plus." action={<Button href="/articles">Voir les articles</Button>} />
  const { ask } = content.articles
  return (
    <Wrap className="pb-24 pt-28 sm:pb-32 sm:pt-36">
      <article id="contenu" className="scroll-mt-20">
        <header className="mx-auto max-w-[760px]">
          {data.draft && <p className="mb-6 w-fit rounded-full bg-accentsoft px-4 py-2.5 text-sm font-medium leading-snug text-accentink">Aperçu : cette version n’est visible que par vous.</p>}
          <a href="/articles" className="appear -ml-1 inline-flex min-h-[44px] items-center gap-1.5 text-[15px] text-soft transition-colors duration-200 hover:text-ink">
            <Icon name="chevron" className="h-4 w-4 rotate-180" /> Tous les articles
          </a>
          <h1 className="appear mt-4 text-balance break-words text-[clamp(2.25rem,6vw,3.75rem)] font-medium leading-[1.05] tracking-[-0.04em]" style={{ animationDelay: '60ms' }}>{a.title}</h1>
          {a.summary && <p className="appear mt-5 text-pretty break-words text-lg leading-relaxed text-soft sm:text-xl sm:leading-[1.5]" style={{ animationDelay: '120ms' }}>{a.summary}</p>}
          <div className="appear mt-6" style={{ animationDelay: '160ms' }}><Facts a={a} /></div>
        </header>
        {a.cover && (
          <div className="appear relative mx-auto mt-10 aspect-[16/10] max-w-[960px] overflow-hidden rounded-[24px] bg-muted ring-1 ring-ink/[0.06] sm:mt-12 sm:aspect-[16/9] lg:rounded-[32px]" style={{ animationDelay: '220ms' }}>
            <img src={a.cover} alt="" decoding="async" className="absolute inset-0 h-full w-full object-cover" />
          </div>
        )}
        <div className={`mx-auto mt-10 max-w-[680px] sm:mt-14 ${proseText}`}><Prose blocks={a.blocks} /></div>
      </article>

      <aside className="mx-auto mt-16 max-w-[760px] rounded-[28px] bg-muted px-6 py-8 sm:mt-20 sm:flex sm:items-center sm:justify-between sm:gap-8 sm:px-9">
        <div className="min-w-0">
          <h2 className="text-balance text-xl font-medium tracking-[-0.02em]">{ask.title}</h2>
          <p className="mt-1.5 text-pretty text-[15px] leading-relaxed text-soft">{ask.text}</p>
        </div>
        <Button href="#contact" className="mt-5 sm:mt-0">M’écrire</Button>
      </aside>

      {data.more.length > 0 && (
        <section aria-labelledby="suite" className="mx-auto mt-20 max-w-[960px] sm:mt-28">
          <h2 id="suite" className="text-2xl font-medium leading-tight tracking-[-0.03em] sm:text-[1.75rem]">À lire ensuite</h2>
          <ul className="mt-6 grid gap-4">{data.more.map((m) => <li key={m.slug}><ArticleRow a={m} /></li>)}</ul>
        </section>
      )}
    </Wrap>
  )
}
