import { content } from '../content'
import { useData } from '../data'
import ReviewCard from '../components/ReviewCard'
import Reveal from '../components/Reveal'
import Section from '../components/Section'

export const card = 'flex min-w-0 flex-col rounded-[28px] bg-muted p-6 sm:p-9'

/* Les avis affiches, geres dans /admin. Aucun avis : pas de section. */
export default function Testimonials() {
  const { testimonials: t } = content
  const { data, error } = useData('/api/reviews', 'reviews')
  const items = data?.reviews
  if (error || (items && !items.length)) return null
  return (
    <Section id="avis" title={t.lead} text={t.text}>
      <ul className={`mt-14 grid gap-4 sm:mt-16 lg:gap-5 ${items?.length === 1 ? 'mx-auto max-w-[720px]' : 'md:grid-cols-2'}`}>
        {items?.map((item, i) => (
          <Reveal as="li" key={item.author + item.quote} delay={(i % 2) * 0.08} className={card}><ReviewCard t={item} /></Reveal>
        ))}
      </ul>
    </Section>
  )
}
