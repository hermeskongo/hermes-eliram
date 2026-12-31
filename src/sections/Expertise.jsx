import { sections } from '../data'
import Section from '../components/Section'
import Logo from '../ui/Logo'

const Tool = ({ name, logo }) => (
  <span className="mr-3 flex h-14 shrink-0 items-center gap-3 rounded-2xl bg-muted pl-2 pr-5 text-[15px] font-medium">
    <Logo name={name} logo={logo} />
    {name}
  </span>
)

/* La rangee defile de sa moitie, toujours a la meme allure. Une rangee trop courte pour
   remplir un grand ecran se repete dans chaque moitie. */
const half = (row) => Array.from({ length: Math.ceil(8 / row.length) }, () => row).flat()

/* Trois rangees qui defilent en sens alternes ; le survol les arrete. */
export default function Expertise() {
  const { title, text, rows } = sections.outils
  if (!rows.length) return null
  return (
    <Section id="expertise" title={title} text={text}>
      <p className="sr-only">{rows.flat().map((t) => t.name).join(', ')}</p>
      <div aria-hidden="true" className="marquee-stage mt-14 flex flex-col gap-3 overflow-hidden [-webkit-mask-image:linear-gradient(to_right,transparent,#000_12%,#000_88%,transparent)] [mask-image:linear-gradient(to_right,transparent,#000_12%,#000_88%,transparent)]">
        {rows.map(half).map((tools, i) => (
          <div key={i} className={`marquee flex w-max ${i % 2 ? 'marquee-back' : ''}`} style={{ '--speed': `${((46 + i * 8) * tools.length) / 8}s` }}>
            {[...tools, ...tools].map((t, k) => <Tool key={k} {...t} />)}
          </div>
        ))}
      </div>
    </Section>
  )
}
