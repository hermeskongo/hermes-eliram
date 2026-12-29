import Reveal from './Reveal'

export const Wrap = ({ className = '', children }) => (
  <div className={`mx-auto w-full max-w-[1200px] px-5 sm:px-8 lg:px-10 ${className}`}>{children}</div>
)

export const h2 = 'text-balance text-[clamp(2rem,4vw,3.25rem)] font-medium leading-[1.06] tracking-[-0.035em]'

/* Une section : un titre centre, une phrase, puis le contenu. */
export default function Section({ id, title, text, children, className = '' }) {
  return (
    <section id={id} className={`scroll-mt-20 pb-24 sm:pb-32 ${className}`}>
      <Wrap>
        <div className="mx-auto flex max-w-[720px] flex-col items-center text-center">
          <Reveal as="h2" className={h2}>{title}</Reveal>
          {text && (
            <Reveal as="p" delay={0.08} className="mt-5 max-w-[560px] text-pretty text-[17px] leading-relaxed text-soft sm:text-lg">
              {text}
            </Reveal>
          )}
        </div>
        {children}
      </Wrap>
    </section>
  )
}
