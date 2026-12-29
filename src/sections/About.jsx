import { content } from '../content'
import Reveal from '../components/Reveal'
import { Wrap, h2 } from '../components/Section'
import Button from '../ui/Button'

export default function About() {
  const { about, identity } = content
  return (
    <section id="about" className="scroll-mt-28 pb-24 sm:pb-32">
      <Wrap>
        <Reveal className="grid gap-2 rounded-[32px] bg-muted p-2.5 md:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:p-3">
          <div className="relative aspect-[4/5] overflow-hidden rounded-[22px] bg-line md:aspect-auto md:min-h-[520px]">
            <img src="/personal-brand.webp" alt={`Portrait de ${identity.name}`} loading="lazy" className="absolute inset-0 h-full w-full object-cover object-[50%_75%]" />
          </div>
          <div className="flex flex-col justify-center px-4 py-8 sm:px-8 lg:px-14">
            <h2 className={h2}>{about.lead}</h2>
            {about.paragraphs.map((p) => (
              <p key={p} className="mt-5 text-pretty text-[17px] leading-relaxed text-soft">{p}</p>
            ))}
            <div className="mt-8 flex flex-wrap gap-2">
              <Button icon="down" href={identity.cv.url} download={identity.cv.filename}>{identity.cv.label}</Button>
              {identity.socials.map((s) => (
                <Button key={s.label} tone="white" icon="out" href={s.url} target="_blank" rel="noreferrer">{s.label}</Button>
              ))}
            </div>
          </div>
        </Reveal>
      </Wrap>
    </section>
  )
}
