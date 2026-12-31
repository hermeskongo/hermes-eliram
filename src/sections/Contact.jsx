import { useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { sendRequest } from '../api'
import { content, projectTypes } from '../content'
import { useChosenProject } from '../motion/contactDraft'
import { useMedia } from '../hooks/useMedia'
import MoreButton from '../components/MoreButton'
import Reveal from '../components/Reveal'
import Availability from '../components/Availability'
import { WhatsAppGlyph, whatsappLink } from '../components/WhatsApp'
import { profile, sections } from '../data'
import Button from '../ui/Button'
import Field from '../ui/Field'
import Icon from '../ui/icons'
import { field, label } from '../ui/input'

/*
  Le contact reprend le cadre lumineux de l'accueil : le titre, les moyens
  directs, puis le formulaire dans sa fenetre. « Envoyer » enregistre la demande
  sur le serveur ; « Par WhatsApp » ouvre la conversation avec le message deja
  ecrit. Une carte de services choisie plus haut preremplit le type de projet.
*/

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

/* Apres l'envoi : la confirmation prend la place du formulaire. */
function Sent({ name, contact, onAgain }) {
  const ref = useRef(null)
  // La page vient de raccourcir : on y ramene l'ecran, et la lecture d'ecran.
  useEffect(() => {
    ref.current.focus({ preventScroll: true })
    ref.current.scrollIntoView({ block: 'center' })
  }, [])
  return (
    <div className="flex min-h-[420px] flex-col items-center justify-center rounded-[18px] border border-ink/[0.06] bg-card px-5 py-14 text-center sm:px-8">
      <span className="appear grid h-14 w-14 place-items-center rounded-full bg-accentsoft text-accentink">
        <Icon name="check" className="h-6 w-6" width={2.25} />
      </span>
      <h3 ref={ref} tabIndex={-1} className="appear mt-6 max-w-full break-words text-balance text-[1.75rem] font-medium leading-tight tracking-[-0.03em] outline-none" style={{ animationDelay: '80ms' }}>
        Merci {name}, c’est&nbsp;envoyé
      </h3>
      <p className="appear mt-3 max-w-[400px] break-words text-pretty text-[17px] leading-relaxed text-soft" style={{ animationDelay: '160ms' }}>
        Je vous réponds sous 24&nbsp;h à <span className="text-ink">{contact}</span>.
      </p>
      <Button as="button" type="button" tone="muted" icon={null} onClick={onAgain} className="appear mt-8" style={{ animationDelay: '240ms' }}>
        Envoyer une autre demande
      </Button>
    </div>
  )
}

function ContactForm({ contact }) {
  const chosen = useChosenProject()
  const types = useMemo(() => projectTypes(sections.services), [])
  const [type, setType] = useState(chosen?.type || types[0])
  // « Le même pour moi » peut porter le nom d'un service qui n'est plus propose.
  const options = useMemo(() => (types.includes(type) ? types : [type, ...types]), [types, type])
  const [when, setWhen] = useState('')
  const [message, setMessage] = useState('')
  const [sending, setSending] = useState(false)
  const [sent, setSent] = useState(null) // { name, contact } une fois la demande partie
  const [error, setError] = useState(null) // { error, field }
  const form = useRef(null)
  const auto = useRef('') // dernier debut de message ecrit par nous

  // Un choix fait plus haut (carte de services, « Le même pour moi ») change le
  // type de projet ; un projet de reference ouvre le message, sauf si la
  // personne y a deja ecrit elle-meme.
  useEffect(() => {
    if (!chosen) return
    setSent(null)
    setType(chosen.type)
    if (!chosen.ref) return
    const next = `Un projet comme ${chosen.ref}\u00a0: `
    const prev = auto.current // lu maintenant : la mise a jour s'execute plus tard
    auto.current = next
    setMessage((m) => (!m.trim() || m === prev ? next : m))
  }, [chosen])

  const read = () => Object.fromEntries([...new FormData(form.current)].map(([k, v]) => [k, String(v).trim()]))

  const onSubmit = async (e) => {
    e.preventDefault()
    if (sending) return
    const { name, company, contact: reach, website } = read()
    setSending(true)
    setError(null)
    const res = await sendRequest({ name, company, contact: reach, type, delay: when, message: message.trim(), website })
    setSending(false)
    if (res.ok) {
      setMessage('')
      setWhen('')
      auto.current = ''
      return setSent({ name, contact: reach })
    }
    setError(res)
    form.current?.elements[res.field]?.focus?.()
  }

  // WhatsApp donne deja le moyen de repondre : seul le nom est demande.
  const onWhatsApp = () => {
    if (!form.current.elements.name.reportValidity()) return
    const { name, company } = read()
    const who = company ? `${name} (${company})` : name
    const lines = [`Projet\u00a0: ${type}`, when && `Délai\u00a0: ${when}`].filter(Boolean).join('\n')
    const text = `Bonjour Hermès,\n\nJe suis ${who}.\n${lines}${message.trim() ? `\n\n${message.trim()}` : ''}`
    window.open(whatsappLink(text), '_blank', 'noopener')
  }

  if (sent) return <Sent {...sent} onAgain={() => setSent(null)} />

  // L'erreur s'affiche sous le champ concerne ; sans champ, au-dessus des boutons.
  const FIELDS = ['name', 'contact', 'company', 'message']
  const at = FIELDS.includes(error?.field) ? error.field : 'form'
  const wrong = (name) => (error && at === name ? { 'aria-invalid': true, 'aria-describedby': 'c-error' } : {})
  const problem = (name) =>
    error && at === name && (
      <p id="c-error" role="alert" className="mt-2 text-pretty text-sm font-medium leading-relaxed text-danger">{error.error}</p>
    )
  return (
    <form
      ref={form}
      onSubmit={onSubmit}
      onInput={(e) => error?.field === e.target.name && setError(null)}
      aria-label="Décrire votre projet"
      className="relative rounded-[18px] border border-ink/[0.06] bg-card p-5 text-left sm:p-8"
    >
      <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
        <Chips name="type" legend="Type de projet" options={options} value={type} onChange={setType} />
        <Chips name="when" legend="Pour quand ?" options={contact.when} value={when} onChange={setWhen} optional />
        <div>
          <label htmlFor="c-name" className={label}>Nom</label>
          <input id="c-name" name="name" required maxLength={100} autoComplete="name" className={`${field} min-h-[48px]`} {...wrong('name')} />
          {problem('name')}
        </div>
        <div>
          <label htmlFor="c-contact" className={label}>E-mail ou WhatsApp</label>
          <input
            id="c-contact"
            name="contact"
            required
            maxLength={160}
            inputMode="email"
            autoComplete="email"
            autoCapitalize="none"
            spellCheck={false}
            placeholder="Pour vous répondre"
            className={`${field} min-h-[48px]`}
            {...wrong('contact')}
          />
          {problem('contact')}
        </div>
        <div className="sm:col-span-2">
          <label htmlFor="c-company" className={label}>
            Entreprise <Optional />
          </label>
          <input id="c-company" name="company" maxLength={120} autoComplete="organization" className={`${field} min-h-[48px]`} {...wrong('company')} />
          {problem('company')}
        </div>
        <div className="sm:col-span-2">
          <label htmlFor="c-message" className={label}>
            En quelques mots <Optional />
          </label>
          <textarea
            id="c-message"
            name="message"
            rows={3}
            maxLength={4000}
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            placeholder="Ce que vous voulez construire."
            className={`${field} resize-y py-3 leading-relaxed`}
            {...wrong('message')}
          />
          {problem('message')}
        </div>
      </div>

      {/* Piege a robots : invisible, hors du clavier et des lecteurs d'ecran. */}
      <div aria-hidden="true" className="absolute left-0 top-0 h-px w-px overflow-hidden opacity-0">
        <input type="text" name="website" tabIndex={-1} autoComplete="off" defaultValue="" />
      </div>

      {problem('form') && <div className="mt-4">{problem('form')}</div>}

      <div className="mt-6 flex flex-col gap-3 sm:flex-row">
        <Button as="button" type="submit" size="lg" icon={sending ? null : 'arrow'} aria-disabled={sending} className="aria-disabled:opacity-60 sm:flex-1">
          {sending ? 'Envoi en cours…' : 'Envoyer'}
        </Button>
        <Button as="button" type="button" tone="muted" size="lg" icon={null} onClick={onWhatsApp}>
          <WhatsAppGlyph className="h-[18px] w-[18px] text-[#1FAF57]" />
          Par WhatsApp
        </Button>
      </div>
      <p className="mt-4 text-pretty text-sm leading-relaxed text-soft">
        Vos coordonnées servent uniquement à vous répondre.
      </p>
    </form>
  )
}

export default function Contact() {
  const { contact } = content
  return (
    <section id="contact" className="scroll-mt-20 px-2 sm:px-3">
      <div className="relative isolate mx-auto max-w-[1800px] overflow-hidden rounded-[28px] sm:rounded-[36px] lg:rounded-[40px]">
        <Field className="-z-10" ceiling={820} />
        <div className="mx-auto flex max-w-[820px] flex-col items-center px-3 pb-16 pt-20 text-center sm:px-6 sm:pb-24 sm:pt-28">
          <Reveal as="h2" className="text-balance px-2 text-[clamp(2.4rem,5.4vw,4rem)] font-medium leading-[1.04] tracking-[-0.04em]">{contact.lead}</Reveal>
          <Reveal as="p" delay={0.08} className="mt-5 max-w-[520px] text-pretty px-2 text-[17px] leading-relaxed text-ink/70 sm:text-lg">
            {contact.body} {contact.response}.
          </Reveal>
          {!profile.available && profile.note && (
            <Reveal delay={0.11} className="mt-6 max-w-full"><Availability available={false} note={profile.note} className="max-w-full" /></Reveal>
          )}
          <Reveal delay={0.14} className="mt-7 flex flex-wrap justify-center gap-2">
            <Button tone="white" icon={null} href={whatsappLink()} target="_blank" rel="noreferrer">
              <WhatsAppGlyph className="h-4 w-4 text-[#1FAF57]" />
              {profile.whatsapp}
            </Button>
            <Button tone="soft" icon={null} href={`mailto:${profile.email}`}>{profile.email}</Button>
          </Reveal>
          <Reveal y={40} amount={0.1} className="mt-12 w-full rounded-[26px] border border-white/60 bg-white/35 dark:border-white/10 dark:bg-white/[0.06] p-2 shadow-window backdrop-blur-md sm:rounded-[30px] sm:p-3">
            <ContactForm contact={contact} />
          </Reveal>
        </div>
      </div>
    </section>
  )
}
