import { content } from '../content'
import ArticleRow from '../components/ArticleRow'
import Reveal from '../components/Reveal'
import Section from '../components/Section'
import { useData } from '../data'
import Button from '../ui/Button'

const SHOWN = 3

/* Les derniers articles, ecrits dans /admin. Aucun article : pas de section. */
export default function Articles() {
  const { articles: t } = content
  const { data, error } = useData('/api/articles', 'articles')
  const items = data?.articles
  if (error || !items?.length) return null
  return (
    <Section id="articles" title={t.lead} text={t.text}>
      <ul className="mx-auto mt-14 grid max-w-[960px] gap-4 sm:mt-16">
        {items.slice(0, SHOWN).map((a) => <Reveal as="li" key={a.slug}><ArticleRow a={a} /></Reveal>)}
      </ul>
      {items.length > SHOWN && <div className="mt-10 flex justify-center"><Button href="/articles">Tous les articles</Button></div>}
    </Section>
  )
}
