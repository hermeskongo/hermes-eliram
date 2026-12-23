import { content } from '../content'

/*
  La bande des outils, entre les projets et les avis : les logos seuls, en
  couleur, qui defilent lentement de droite a gauche. La liste est ecrite deux
  fois a la suite et la piste avance de la moitie de sa largeur : la boucle ne
  se voit pas. Le survol arrete la bande et montre le nom de l'outil ; les bords
  s'effacent en fondu. Sous « animations reduites », rien ne bouge : les logos
  passent a la ligne, centres.
*/
function Logo({ t }) {
  const src = t.img || `/logos/${t.logo}${t.ink ? '' : '-color'}.svg`
  return (
    <li className="group/t relative flex shrink-0 flex-col items-center">
      <img src={src} alt={t.name} title={t.name} decoding="async" className="h-9 w-9 object-contain sm:h-10 sm:w-10" />
      <span
        aria-hidden="true"
        className="pointer-events-none absolute top-full mt-2 whitespace-nowrap font-mono text-[0.65rem] uppercase tracking-[0.14em] text-muted opacity-0 transition-opacity duration-300 group-hover/t:opacity-100"
      >
        {t.name}
      </span>
    </li>
  )
}

export default function TechStrip() {
  const { stack } = content
  return (
    <section aria-label="Les outils de mes projets" className="relative overflow-hidden border-y border-line py-10 sm:py-12">
      <div className="tech-mask">
        <div className="tech-track flex w-max">
          {[0, 1].map((copy) => (
            <ul
              key={copy}
              aria-hidden={copy === 1 || undefined}
              className="tech-list flex shrink-0 items-center gap-12 pb-5 pr-12 sm:gap-16 sm:pr-16"
            >
              {stack.map((t) => (
                <Logo key={t.name} t={t} />
              ))}
            </ul>
          ))}
        </div>
      </div>
    </section>
  )
}
