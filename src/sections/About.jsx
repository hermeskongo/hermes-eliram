import { content } from '../content'
import { cv, profile } from '../data'
import Reveal from '../components/Reveal'
import { Wrap, h2 } from '../components/Section'
import Button from '../ui/Button'

export default function About() {
  const english = cv('en')
  return (
    <section id="about" className="scroll-mt-28 pb-24 sm:pb-32">
      <Wrap>
        <Reveal className="grid gap-2 rounded-[32px] bg-muted p-2.5 md:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:p-3">
          <div className="relative aspect-[4/5] overflow-hidden rounded-[22px] bg-line md:aspect-auto md:min-h-[520px]">
            <img
              src={profile.photo}
              alt={`Portrait de ${content.name}`}
              loading="lazy"
              className="absolute inset-0 h-full w-full object-cover"
              style={{ objectPosition: `${profile.photoX}% ${profile.photoY}%` }}
            />
          </div>
          <div className="flex min-w-0 flex-col justify-center px-4 py-8 sm:px-8 lg:px-14">
            <h2 className={`break-words ${h2}`}>{profile.aboutTitle}</h2>
            {profile.about.split(/\n{2,}/).map((p, i) => (
              <p key={i} className="mt-5 whitespace-pre-line text-pretty break-words text-[17px] leading-relaxed text-soft">{p}</p>
            ))}
            <div className="mt-8 flex flex-wrap gap-2">
              <Button icon="down" {...cv('fr')}>Télécharger mon CV</Button>
              {english && <Button tone="white" icon="down" lang="en" {...english}>CV in English</Button>}
              {profile.socials.map((s) => (
                <Button key={s.url} tone="white" icon="out" href={s.url} target="_blank" rel="noreferrer">{s.label}</Button>
              ))}
            </div>
          </div>
        </Reveal>
      </Wrap>
    </section>
  )
}
