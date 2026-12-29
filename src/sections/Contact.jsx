import { useEffect, useId, useLayoutEffect, useRef, useState } from 'react'
import { content } from '../content'
import { useChosenProject } from '../motion/contactDraft'
import { useMedia } from '../hooks/useMedia'
import MoreButton from '../components/MoreButton'
import Reveal from '../components/Reveal'
import { WhatsAppGlyph } from '../components/WhatsApp'
import Button from '../ui/Button'
import Field from '../ui/Field'

/*
  Le contact reprend le cadre lumineux de l'accueil : le titre, les moyens
  directs, puis le formulaire dans sa fenetre. Il n'envoie rien a un serveur : il
  ouvre WhatsApp ou la messagerie avec le message deja ecrit, ce qui marche aussi
  sur un telephone sans appli e-mail configuree. Une carte de services choisie
  plus haut preremplit le type de projet.
*/

const field =
  'block w-full rounded-xl bg-muted px-4 text-base text-ink ring-1 ring-ink/[0.08] transition-shadow duration-200 placeholder:text-soft/80 focus:outline-none focus:ring-2 focus:ring-accent'
const label = 'mb-2 block text-sm font-medium'
const Optional = () => <span className="font-normal text-soft">(facultatif)</span>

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
        {legend} {optional && <Optional />}
        {hiddenChoice && <span className="font-normal text-accentink">: {value}</span>}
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
              <span className="inline-flex min-h-[40px] items-center rounded-full bg-muted px-4 text-sm text-ink/80 transition-colors duration-200 hover:bg-line peer-checked:bg-ink peer-checked:text-onink peer-focus-visible:ring-2 peer-focus-visible:ring-accent peer-focus-visible:ring-offset-2">
                {o}
              </span>
            </label>
          ))}
        </div>
        {folds && (
          <span
            aria-hidden="true"
            className={`pointer-events-none absolute inset-x-0 bottom-0 h-14 bg-gradient-to-t from-card to-transparent transition-opacity duration-[700ms] ease-out motion-reduce:transition-none ${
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
      className="rounded-[18px] border border-ink/[0.06] bg-card p-5 text-left sm:p-8"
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
            Entreprise <Optional />
          </label>
          <input id="c-company" name="company" autoComplete="organization" className={`${field} min-h-[48px]`} />
        </div>
        <div className="sm:col-span-2">
          <label htmlFor="c-message" className={label}>
            En quelques mots <Optional />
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
        <Button as="button" type="submit" size="lg" onClick={() => (via.current = 'whatsapp')} icon={null} className="sm:flex-1">
          <WhatsAppGlyph className="h-[18px] w-[18px]" />
          Envoyer sur WhatsApp
        </Button>
        <Button as="button" type="submit" tone="muted" size="lg" onClick={() => (via.current = 'email')}>
          Par e-mail
        </Button>
      </div>
      <p className="mt-4 text-pretty text-sm leading-relaxed text-soft">
        Le bouton ouvre WhatsApp ou votre messagerie avec le message déjà écrit : il ne reste qu'à l'envoyer.
      </p>
    </form>
  )
}

export default function Contact() {
  const { contact, identity } = content
  return (
    <section id="contact" className="scroll-mt-20 px-2 sm:px-3">
      <div className="relative isolate mx-auto max-w-[1800px] overflow-hidden rounded-[28px] sm:rounded-[36px] lg:rounded-[40px]">
        <Field className="-z-10" ceiling={820} />
        <div className="mx-auto flex max-w-[820px] flex-col items-center px-3 pb-16 pt-20 text-center sm:px-6 sm:pb-24 sm:pt-28">
          <Reveal as="h2" className="text-balance px-2 text-[clamp(2.4rem,5.4vw,4rem)] font-medium leading-[1.04] tracking-[-0.04em]">{contact.lead}</Reveal>
          <Reveal as="p" delay={0.08} className="mt-5 max-w-[520px] text-pretty px-2 text-[17px] leading-relaxed text-ink/70 sm:text-lg">
            {contact.body} {contact.response}.
          </Reveal>
          <Reveal delay={0.14} className="mt-7 flex flex-wrap justify-center gap-2">
            <Button tone="white" icon={null} href={identity.whatsapp.url} target="_blank" rel="noreferrer">
              <WhatsAppGlyph className="h-4 w-4 text-[#1FAF57]" />
              {identity.whatsapp.label}
            </Button>
            <Button tone="soft" icon={null} href={`mailto:${identity.email}`}>{identity.email}</Button>
          </Reveal>
          <Reveal y={40} amount={0.1} className="mt-12 w-full rounded-[26px] border border-white/60 bg-white/35 dark:border-white/10 dark:bg-white/[0.06] p-2 shadow-window backdrop-blur-md sm:rounded-[30px] sm:p-3">
            <ContactForm identity={identity} contact={contact} />
          </Reveal>
        </div>
      </div>
    </section>
  )
}
