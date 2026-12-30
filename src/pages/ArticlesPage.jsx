import { useEffect, useState } from 'react'
import ArticleRow from '../components/ArticleRow'
import Empty from '../components/Empty'
import { Wrap } from '../components/Section'
import { content } from '../content'
import { useData } from '../data'
import Button from '../ui/Button'

/* Tous les articles. La rubrique choisie reste dans l'adresse : /articles?rubrique=technique. */
export default function ArticlesPage() {
  const { articles: t } = content
  const { data, error, retry } = useData('/api/articles', 'articles')
  const [topic, setTopic] = useState(() => new URLSearchParams(location.search).get('rubrique'))
  useEffect(() => {
    document.title = 'Articles — Hermès Kongo'
  }, [])

  if (error) return <Empty title="Les articles n’ont pas pu s’afficher." action={<Button as="button" type="button" icon={null} onClick={retry}>Réessayer</Button>} />
  if (!data) return <div className="min-h-screen" />
  const all = data.articles
  if (!all.length) return <Empty title="Aucun article pour l’instant." action={<Button href="/">Retour à l’accueil</Button>} />

  const topics = Object.keys(t.topics).filter((k) => all.some((a) => a.topic === k))
  const open = topics.includes(topic) ? topic : null
  const choose = (k) => {
    setTopic(k)
    history.replaceState(null, '', k ? `/articles?rubrique=${k}` : '/articles')
  }
  return (
    <Wrap className="pb-24 pt-32 sm:pb-32 sm:pt-40">
      <div id="contenu" className="mx-auto max-w-[960px] scroll-mt-28">
        <h1 className="appear text-[clamp(2.75rem,7vw,4.5rem)] font-medium leading-[1] tracking-[-0.045em]">{t.title}</h1>
        <p className="appear mt-5 max-w-[560px] text-pretty text-[17px] leading-relaxed text-soft sm:text-lg" style={{ animationDelay: '60ms' }}>{t.text}</p>
        {topics.length > 1 && (
          <div role="group" aria-label="Rubrique" className="appear mt-8 flex flex-wrap gap-2" style={{ animationDelay: '120ms' }}>
            {[null, ...topics].map((k) => (
              <button key={k} type="button" aria-pressed={open === k} onClick={() => choose(k)} className={`h-11 rounded-full px-5 text-sm font-medium transition-colors duration-200 ${open === k ? 'bg-ink text-onink' : 'bg-muted hover:bg-line'}`}>
                {k ? t.topics[k] : 'Tous'}
              </button>
            ))}
          </div>
        )}
        <ul className="appear mt-10 grid gap-4" style={{ animationDelay: '180ms' }}>
          {all.filter((a) => !open || a.topic === open).map((a) => <li key={a.slug}><ArticleRow a={a} as="h2" /></li>)}
        </ul>
      </div>
    </Wrap>
  )
}
