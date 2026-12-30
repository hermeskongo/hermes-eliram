import Availability from '../components/Availability'
import { cv, profile } from '../data'
import Button from '../ui/Button'
import Field from '../ui/Field'
import Workbench from './Workbench'

export default function Hero() {
  const headline = profile.headline.split('\n')
  const at = (ms) => ({ style: { animationDelay: `${ms}ms` } })
  return (
    <section id="top" className="px-2 pt-2 sm:px-3 sm:pt-3">
      <div className="relative isolate mx-auto max-w-[1800px] overflow-hidden rounded-[28px] sm:rounded-[36px] lg:rounded-[40px]">
        <Field className="-z-10" ceiling={700} />
        <div className="relative mx-auto flex max-w-[960px] flex-col items-center px-5 pt-[7.5rem] text-center sm:pt-36 lg:pt-[9.5rem]">
          {profile.note && <Availability available={profile.available} note={profile.note} href="#contact" className="appear max-w-[calc(100vw-1.5rem)]" {...at(80)} />}
          <h1 className="appear mt-7 text-balance text-[min(2.6rem,9.2vw)] sm:text-[clamp(2.45rem,5.6vw,4.5rem)] font-medium leading-[1.02] tracking-[-0.04em]" {...at(160)}>
            {headline.map((l, i) => (
              <span key={i} className="block">{l}{i < headline.length - 1 ? ' ' : ''}</span>
            ))}
          </h1>
          <p className="appear mt-6 max-w-[620px] text-pretty text-[17px] leading-[1.55] text-ink/70 sm:text-xl sm:leading-[1.5]" {...at(240)}>
            {profile.intro}
          </p>
          <div className="appear mt-8 flex flex-wrap justify-center gap-2" {...at(320)}>
            <Button tone="hero" size="lg" href="#contact">Démarrer un projet</Button>
            <Button tone="soft" size="lg" icon="down" {...cv('fr')}>Mon CV</Button>
          </div>
        </div>
        <div className="appear relative mx-auto mt-12 max-w-[1136px] px-3 sm:mt-14 sm:px-6 md:h-[470px]" style={{ '--appear-y': '48px', animationDelay: '420ms' }}>
          <div className="-mb-6 md:mb-0"><Workbench /></div>
        </div>
      </div>
    </section>
  )
}
