import { useEffect, useId, useLayoutEffect, useRef, useState } from 'react'
import { motion, useReducedMotion, useScroll, useTransform } from 'framer-motion'
import { content } from '../content'
import { parseAccent } from '../motion/RevealText'
import { useChosenProject } from '../motion/contactDraft'
import { useMedia } from '../hooks/useScrub'
import MoreButton from '../components/MoreButton'

const ease = [0.16, 1, 0.3, 1]

/*
  Le bloc orange du contact. En entrant a l'ecran il s'elargit jusqu'aux bords
  (echelle 0,9 → 1, coins qui s'adoucissent), comme une page qui se pose. Le
  titre monte mot par mot.

  A gauche : les moyens directs (WhatsApp, e-mail), le delai de reponse, le CV.
  A droite : un court formulaire. Il n'envoie rien a un serveur : il ouvre
  WhatsApp ou la messagerie avec le message deja ecrit, ce qui marche aussi sur
  un telephone sans appli e-mail configuree. Une carte de services choisie plus
  haut preremplit le type de projet.
*/

const field =
  'block w-full rounded-xl bg-sand/[0.07] px-4 text-base text-sand ring-1 ring-sand/20 transition-shadow duration-300 placeholder:text-sand/40 focus:outline-none focus:ring-2 focus:ring-clay'
const label = 'mb-2 block font-mono text-[0.7rem] uppercase tracking-[0.16em] text-sand/70'

// Rangees entieres visibles avant « Voir plus », sur telephone.
const ROWS = 3

/*
  Des pastilles a choix unique (boutons radio caches derriere leur etiquette) :
  un clic suffit, rien a taper. Sur telephone, une longue liste se replie comme
  un avis client : trois rangees, la quatrieme a moitie voilee pour montrer
  qu'il y a une suite, puis « Voir plus ». Si le choix en cours est dans la
  partie cachee (carte de services choisie plus haut, liste repliee apres coup),
  il s'affiche a cote du titre : on sait toujours ce qui sera envoye.
*/
function Chips({ name, legend, options, value, onChange, optional }) {
  const innerRef = useRef(null)
  const id = useId()
  const phone = useMedia('(max-width: 639px)')
  const [open, setOpen] = useState(false)
  // `visible` : nombre de pastilles dans les rangees entieres de l'etat replie.
  const [m, setM] = useState({ clamp: 0, full: 0, visible: Infinity })

  useLayoutEffect(() => {
    const el = innerRef.current
    if (!el || !phone) return
    const measure = () => {
      const chips = [...el.children]
      const tops = [...new Set(chips.map((c) => c.offsetTop))]
      // Une seule rangee cachee ne vaut pas un bouton.
      const long = tops.length > ROWS + 1
      const next = {
        full: el.offsetHeight,
        clamp: long ? Math.round(tops[ROWS] + chips[0].offsetHeight * 0.6) : 0,
        visible: long ? chips.filter((c) => c.offsetTop < tops[ROWS]).length : Infinity,
      }
      setM((p) => (p.clamp === next.clamp && p.full === next.full && p.visible === next.visible ? p : next))
    }
    measure()
    const ro = new ResizeObserver(measure)
    ro.observe(el)
    ;[...el.children].forEach((c) => ro.observe(c))
    return () => ro.disconnect()
  }, [phone, options])

  const folds = phone && m.clamp > 0
  const folded = folds && !open
  const hiddenChoice = folded && options.indexOf(value) >= m.visible

  return (
    <fieldset className="min-w-0 sm:col-span-2">
      <legend className={label}>
        {legend} {optional && <span className="normal-case tracking-normal text-sand/45">(facultatif)</span>}
        {hiddenChoice && <span className="normal-case tracking-normal text-clay">: {value}</span>}
      </legend>
      {/* Marge et retrait de 4px : le contour des pastilles n'est pas rogne. */}
      <div
        id={id}
        style={{ height: folds ? (open ? m.full : m.clamp) : 'auto' }}
        className="relative -m-1 overflow-hidden overflow-clip transition-[height] duration-[700ms] ease-[cubic-bezier(0.16,1,0.3,1)] motion-reduce:transition-none"
      >
        <div ref={innerRef} className="relative flex flex-wrap gap-2 p-1">
          {options.map((o, i) => (
            <label key={o} className="relative cursor-pointer">
              <input
                type="radio"
                name={name}
                value={o}
                checked={value === o}
                onChange={() => onChange(o)}
                onClick={() => optional && value === o && onChange('')}
                // Au clavier, atteindre une pastille cachee deplie la liste.
                onFocus={() => folded && i >= m.visible && setOpen(true)}
                className="peer sr-only"
              />
              <span className="inline-flex min-h-[40px] items-center rounded-full px-4 text-sm text-sand/85 ring-1 ring-sand/25 transition-colors duration-300 hover:ring-sand/50 peer-checked:bg-sand peer-checked:text-cocoa peer-checked:ring-sand peer-focus-visible:ring-2 peer-focus-visible:ring-clay">
                {o}
              </span>
            </label>
          ))}
        </div>
        {folds && (
          <span
            aria-hidden="true"
            className={`pointer-events-none absolute inset-x-0 bottom-0 h-14 bg-gradient-to-t from-cocoa to-transparent transition-opacity duration-[700ms] ease-out motion-reduce:transition-none ${
              open ? 'opacity-0' : 'opacity-100'
            }`}
          />
        )}
      </div>
      {folds && (
        <MoreButton open={open} onToggle={() => setOpen((v) => !v)} controls={id} label={`de choix : ${legend}`} />
      )}
    </fieldset>
  )
}

function ContactForm({ identity, contact }) {
  const chosen = useChosenProject()
  const [type, setType] = useState(chosen?.type || contact.types[0])
  const [when, setWhen] = useState('')
  const [message, setMessage] = useState('')
  const via = useRef('whatsapp')
  const auto = useRef('') // dernier debut de message ecrit par nous

  // Un choix fait plus haut (carte de services, « Le même pour moi ») change le
  // type de projet ; un projet de reference ouvre le message, sauf si la
  // personne y a deja ecrit elle-meme.
  useEffect(() => {
    if (!chosen) return
    setType(chosen.type)
    if (!chosen.ref) return
    const next = `Un projet comme ${chosen.ref}\u00a0: `
    const prev = auto.current // lu maintenant : la mise a jour s'execute plus tard
    auto.current = next
    setMessage((m) => (!m.trim() || m === prev ? next : m))
  }, [chosen])

  const onSubmit = (e) => {
    e.preventDefault()
    const f = new FormData(e.currentTarget)
    const name = String(f.get('name') || '').trim()
    const company = String(f.get('company') || '').trim()
    const who = company ? `${name} (${company})` : name
    const lines = [`Projet\u00a0: ${type}`, when && `Délai\u00a0: ${when}`].filter(Boolean).join('\n')
    const text = `Bonjour Hermès,\n\nJe suis ${who}.\n${lines}${message.trim() ? `\n\n${message.trim()}` : ''}`
    if (via.current === 'whatsapp') {
      window.open(`${identity.whatsapp.url}?text=${encodeURIComponent(text)}`, '_blank', 'noopener')
    } else {
      window.location.href = `mailto:${identity.email}?subject=${encodeURIComponent(`Projet : ${type}`)}&body=${encodeURIComponent(text)}`
    }
  }

  return (
    <form
      onSubmit={onSubmit}
      aria-label="Décrire votre projet"
      className="rounded-[1.6rem] bg-cocoa p-6 text-sand shadow-[0_30px_60px_-30px_rgba(14,34,54,0.8)] sm:p-8"
    >
      <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
        <Chips name="type" legend="Type de projet" options={contact.types} value={type} onChange={setType} />
        <Chips name="when" legend="Pour quand ?" options={contact.when} value={when} onChange={setWhen} optional />
        <div>
          <label htmlFor="c-name" className={label}>Nom</label>
          <input id="c-name" name="name" required autoComplete="name" className={`${field} min-h-[48px]`} />
        </div>
        <div>
          <label htmlFor="c-company" className={label}>
            Entreprise <span className="normal-case tracking-normal text-sand/45">(facultatif)</span>
          </label>
          <input id="c-company" name="company" autoComplete="organization" className={`${field} min-h-[48px]`} />
        </div>
        <div className="sm:col-span-2">
          <label htmlFor="c-message" className={label}>
            En quelques mots <span className="normal-case tracking-normal text-sand/45">(facultatif)</span>
          </label>
          <textarea
            id="c-message"
            name="message"
            rows={3}
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            placeholder="Ce que vous voulez construire."
            className={`${field} resize-y py-3 leading-relaxed`}
          />
        </div>
      </div>

      <div className="mt-6 flex flex-col gap-3 sm:flex-row">
        <button
          type="submit"
          onClick={() => (via.current = 'whatsapp')}
          className="group inline-flex min-h-[52px] flex-1 items-center justify-center gap-3 whitespace-nowrap rounded-full bg-sand px-5 font-mono text-sm uppercase tracking-[0.1em] text-cocoa transition-colors duration-300 hover:bg-clay"
        >
          Envoyer sur WhatsApp
          <span aria-hidden="true" className="transition-transform duration-300 group-hover:rotate-45">↗</span>
        </button>
        <button
          type="submit"
          onClick={() => (via.current = 'email')}
          className="inline-flex min-h-[52px] items-center justify-center gap-3 whitespace-nowrap rounded-full px-7 font-mono text-sm uppercase tracking-[0.1em] text-sand ring-1 ring-sand/30 transition-colors duration-300 hover:bg-sand/10"
        >
          Par e-mail
        </button>
      </div>
      <p className="mt-4 text-pretty text-sm font-light leading-relaxed text-sand/60">
        Le bouton ouvre WhatsApp ou votre messagerie avec le message déjà écrit : il ne reste qu'à l'envoyer.
      </p>
    </form>
  )
}

export default function Contact() {
  const { contact, identity } = content
  const ref = useRef(null)
  const reduce = useReducedMotion()
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start end', 'start 0.25'] })
  const scale = useTransform(scrollYProgress, [0, 1], [0.88, 1])
  const radius = useTransform(scrollYProgress, [0, 1], [72, 28])
  const n = content.nav.findIndex((x) => x.id === 'contact') + 1
  const words = parseAccent(contact.lead).flatMap((p) => p.t.split(' ').filter(Boolean).map((w) => ({ w, em: p.em })))

  return (
    <section id="contact" ref={ref} className="scroll-mt-24 overflow-x-clip px-3 py-16 sm:px-5 sm:py-24">
      <motion.div
        style={reduce ? { borderRadius: 28 } : { scale, borderRadius: radius }}
        className="relative mx-auto max-w-[1600px] overflow-hidden bg-ember px-6 py-20 text-cocoa sm:px-12 sm:py-28"
      >
        {/* grain + grand cercle decoratif */}
        <div className="tex-paper pointer-events-none absolute inset-0 opacity-[0.08]" aria-hidden="true" />
        <div aria-hidden="true" className="pointer-events-none absolute -right-40 -top-40 h-[34rem] w-[34rem] rounded-full border border-cocoa/20" />
        <div aria-hidden="true" className="pointer-events-none absolute -right-24 -top-24 h-[26rem] w-[26rem] rounded-full border border-cocoa/15" />

        <div className="relative mx-auto max-w-[1240px]">
          <div className="flex items-center gap-4 font-mono text-xs uppercase tracking-[0.2em] text-cocoa/75">
            <span className="tabular">{String(n).padStart(2, '0')}</span>
            <span className="h-px w-16 bg-cocoa/50" aria-hidden="true" />
            <span>Contact</span>
          </div>

          <div className="mt-8 grid grid-cols-1 items-start gap-12 lg:grid-cols-[minmax(0,1fr)_minmax(0,31rem)] lg:gap-16">
            <div className="min-w-0">
              <motion.h2
                className="font-display text-[clamp(3rem,8vw,6.5rem)] font-extrabold leading-[0.92] tracking-[-0.045em]"
                aria-label={parseAccent(contact.lead).map((p) => p.t).join('')}
                initial="hidden"
                whileInView="show"
                viewport={{ once: true, amount: 0.5 }}
                variants={{ hidden: {}, show: { transition: { staggerChildren: 0.07 } } }}
              >
                {words.map(({ w, em }, i) => (
                  <span key={i} aria-hidden="true" className="mr-[0.22em] inline-block overflow-hidden pb-[0.1em] align-bottom">
                    <motion.span
                      className={`inline-block ${em ? 'font-serif font-normal italic tracking-normal text-paper' : ''}`}
                      variants={{ hidden: { y: '110%' }, show: { y: '0%', transition: { duration: 0.9, ease } } }}
                    >
                      {w}
                    </motion.span>
                  </span>
                ))}
              </motion.h2>
              <p className="mt-8 max-w-lg text-pretty text-xl font-light text-cocoa/90">{contact.body}</p>
              <p className="mt-4 inline-flex items-center gap-3 font-mono text-xs uppercase tracking-[0.16em] text-cocoa">
                <span className="h-px w-8 bg-cocoa/60" aria-hidden="true" />
                {contact.response}
              </p>
              <p className="mt-2 font-mono text-xs uppercase tracking-[0.16em] text-cocoa/75">
                {identity.location} ({identity.timezone}) · à distance
              </p>

              {/* Les moyens directs, du plus rapide au plus formel. */}
              <ul className="mt-10 space-y-3">
                <li>
                  <a
                    href={identity.whatsapp.url}
                    target="_blank"
                    rel="noreferrer"
                    className="group inline-flex max-w-full items-baseline gap-3 font-display text-[clamp(1.2rem,3vw,2rem)] font-semibold tracking-[-0.02em]"
                  >
                    <span className="shrink-0 font-mono text-xs font-normal uppercase tracking-[0.16em] text-cocoa/75">WhatsApp</span>
                    <span className="relative truncate">
                      {identity.whatsapp.label}
                      <span className="absolute -bottom-1 left-0 h-[2px] w-full origin-left scale-x-0 bg-cocoa transition-transform duration-500 ease-out group-hover:scale-x-100" />
                    </span>
                  </a>
                </li>
                <li>
                  <a
                    href={`mailto:${identity.email}`}
                    className="group inline-flex max-w-full items-baseline gap-3 font-display text-[clamp(1.2rem,3vw,2rem)] font-semibold tracking-[-0.02em]"
                  >
                    <span className="shrink-0 font-mono text-xs font-normal uppercase tracking-[0.16em] text-cocoa/75">E-mail</span>
                    <span className="relative truncate">
                      {identity.email}
                      <span className="absolute -bottom-1 left-0 h-[2px] w-full origin-left scale-x-0 bg-cocoa transition-transform duration-500 ease-out group-hover:scale-x-100" />
                    </span>
                  </a>
                </li>
              </ul>

              <ul className="mt-8 flex flex-wrap gap-x-8 gap-y-2">
                <li>
                  <a
                    href={identity.cv.url}
                    download={identity.cv.filename}
                    className="inline-flex min-h-[44px] items-center font-mono text-sm uppercase tracking-[0.14em] text-cocoa transition-colors hover:text-paper"
                  >
                    CV (PDF) ↓
                  </a>
                </li>
                {identity.socials.map((s) => (
                  <li key={s.label}>
                    <a
                      href={s.url}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex min-h-[44px] items-center font-mono text-sm uppercase tracking-[0.14em] text-cocoa/80 transition-colors hover:text-cocoa"
                    >
                      {s.label} ↗
                    </a>
                  </li>
                ))}
              </ul>
            </div>

            <ContactForm identity={identity} contact={contact} />
          </div>
        </div>
      </motion.div>
    </section>
  )
}
