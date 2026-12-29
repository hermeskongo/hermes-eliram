import { content } from '../content'
import Button from '../ui/Button'
import Field from '../ui/Field'
import Icon from '../ui/icons'
import Workbench from './Workbench'

export default function Hero() {
  const { identity } = content
  const at = (ms) => ({ style: { animationDelay: `${ms}ms` } })
  return (
    <section id="top" className="px-2 pt-2 sm:px-3 sm:pt-3">
      <div className="relative isolate mx-auto max-w-[1800px] overflow-hidden rounded-[28px] sm:rounded-[36px] lg:rounded-[40px]">
        <Field className="-z-10" ceiling={700} />
        <div className="relative mx-auto flex max-w-[960px] flex-col items-center px-5 pt-[7.5rem] text-center sm:pt-36 lg:pt-[9.5rem]">
          <a
            href={identity.announce.href}
            className="appear group inline-flex h-[34px] whitespace-nowrap items-center gap-2 rounded-full border border-ink/[0.06] bg-card pl-1.5 pr-3 text-[13px] font-medium leading-none shadow-tile"
            {...at(80)}
          >
            <span className="flex h-[22px] items-center rounded-full bg-accentsoft px-2 text-xs text-accentink">{identity.announce.tag}</span>
            {identity.announce.text}
            <Icon name="chevron" className="-ml-1 h-3.5 w-3.5 opacity-50 transition-transform duration-300 group-hover:translate-x-0.5" />
          </a>
          <h1 className="appear mt-7 text-balance text-[min(2.6rem,9.2vw)] sm:text-[clamp(2.45rem,5.6vw,4.5rem)] font-medium leading-[1.02] tracking-[-0.04em]" {...at(160)}>
            {identity.tagline.map((l, i) => (
              <span key={l} className="block">{l}{i < identity.tagline.length - 1 ? ' ' : ''}</span>
            ))}
          </h1>
          <p className="appear mt-6 max-w-[620px] text-pretty text-[17px] leading-[1.55] text-ink/70 sm:text-xl sm:leading-[1.5]" {...at(240)}>
            {identity.audience}
          </p>
          <div className="appear mt-8 flex flex-wrap justify-center gap-2" {...at(320)}>
            <Button tone="hero" size="lg" href="#contact">Démarrer un projet</Button>
            <Button tone="soft" size="lg" icon="down" href={identity.cv.url} download={identity.cv.filename}>Mon CV</Button>
          </div>
        </div>
        <div className="appear relative mx-auto mt-12 max-w-[1136px] px-3 sm:mt-14 sm:px-6 md:h-[470px]" style={{ '--appear-y': '48px', animationDelay: '420ms' }}>
          <div className="-mb-6 md:mb-0"><Workbench /></div>
        </div>
      </div>
    </section>
  )
}
