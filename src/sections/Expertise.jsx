import { content } from '../content'
import Section from '../components/Section'

// Logos presque noirs : inverses sur fond sombre.
const DARK_LOGOS = ['nextdotjs', 'express', 'socketdotio', 'prisma']

function Tool({ name }) {
  const slug = content.expertise.icons[name]
  return (
    <span className="mr-3 flex h-14 shrink-0 items-center gap-3 rounded-2xl bg-muted pl-2 pr-5 text-[15px] font-medium">
      <span className="grid h-10 w-10 place-items-center rounded-xl bg-card shadow-tile">
        {slug ? <img src={`/logos/${slug}-color.svg`} alt="" width="20" height="20" className={`h-5 w-5 ${DARK_LOGOS.includes(slug) ? 'dark:invert' : 'dark:brightness-125'}`} /> : <span className="text-xs font-semibold text-soft">{name.slice(0, 2)}</span>}
      </span>
      {name}
    </span>
  )
}

/* Trois rangees qui defilent en sens alternes ; le survol les arrete. */
export default function Expertise() {
  const { expertise } = content
  return (
    <Section id="expertise" title={expertise.lead} text={expertise.text}>
      <p className="sr-only">{expertise.rows.flat().join(', ')}</p>
      <div aria-hidden="true" className="marquee-stage mt-14 flex flex-col gap-3 overflow-hidden [-webkit-mask-image:linear-gradient(to_right,transparent,#000_12%,#000_88%,transparent)] [mask-image:linear-gradient(to_right,transparent,#000_12%,#000_88%,transparent)]">
        {expertise.rows.map((row, i) => (
          <div key={i} className={`marquee flex w-max ${i % 2 ? 'marquee-back' : ''}`} style={{ '--speed': `${46 + i * 8}s` }}>
            {[...row, ...row].map((t, k) => <Tool key={k} name={t} />)}
          </div>
        ))}
      </div>
    </Section>
  )
}
