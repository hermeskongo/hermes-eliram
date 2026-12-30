import { useEffect, useRef, useState } from 'react'
import { sendReview } from '../api'
import { WhatsAppGlyph } from '../components/WhatsApp'
import { content } from '../content'
import { useData } from '../data'
import Button from '../ui/Button'
import Field from '../ui/Field'
import Icon from '../ui/icons'
import { field, label } from '../ui/input'
import Star from '../ui/Star'

/* La page ou un client ecrit son avis, avec le lien recu. Dans sa langue : elle est
   choisie en creant le lien. */
const T = {
  fr: {
    title: 'Comment s’est passé notre travail ?',
    hello: (name, project) => `Bonjour ${name}. ${project ? `Racontez en quelques phrases notre travail sur ${project}.` : 'Racontez-le en quelques phrases.'}`,
    rating: 'Votre note',
    star: (n) => `${n} sur 5`,
    optional: '(facultatif)',
    quote: 'Votre avis',
    hint: 'Ce que vous attendiez, comment ça s’est passé, ce que ça a changé pour vous.',
    name: 'Votre nom',
    company: 'Entreprise',
    send: 'Envoyer mon avis',
    sending: 'Envoi en cours…',
    consent: 'En l’envoyant, vous acceptez que je le publie sur mon portfolio, avec votre nom et votre entreprise.',
    thanks: (name) => `Merci ${name}, c’est envoyé`,
    thanksText: 'Je le lis, puis je le publie sur mon portfolio.',
    done: 'Votre avis est déjà envoyé',
    doneText: 'Merci ! Si vous voulez le corriger, demandez-moi un nouveau lien.',
    gone: 'Ce lien n’est plus valable',
    goneText: 'Demandez-m’en un nouveau, je vous l’envoie tout de suite.',
    down: 'La page n’a pas pu s’afficher',
    downText: 'Vérifiez votre connexion et réessayez.',
    retry: 'Réessayer',
    site: 'Voir mon portfolio',
    write: 'M’écrire sur WhatsApp',
    failed: 'L’envoi n’a pas abouti. Vérifiez votre connexion et réessayez.',
  },
  en: {
    title: 'How was working together?',
    hello: (name, project) => `Hi ${name}. ${project ? `Tell me in a few sentences how our work on ${project} went.` : 'A few sentences are enough.'}`,
    rating: 'Your rating',
    star: (n) => `${n} out of 5`,
    optional: '(optional)',
    quote: 'Your review',
    hint: 'What you needed, how it went, what it changed for you.',
    name: 'Your name',
    company: 'Company',
    send: 'Send my review',
    sending: 'Sending…',
    consent: 'By sending it, you agree that I publish it on my portfolio with your name and company.',
    thanks: (name) => `Thank you ${name}, it’s sent`,
    thanksText: 'I’ll read it, then publish it on my portfolio.',
    done: 'Your review has already been sent',
    doneText: 'Thank you! If you want to correct it, ask me for a new link.',
    gone: 'This link is no longer valid',
    goneText: 'Ask me for a new one and I’ll send it right away.',
    down: 'The page could not load',
    downText: 'Check your connection and try again.',
    retry: 'Try again',
    site: 'See my portfolio',
    write: 'Message me on WhatsApp',
    failed: 'It could not be sent. Check your connection and try again.',
    // Le serveur repond en francais : ici, on dit la meme chose en anglais.
    errors: { quote: 'Please check your review: it is empty or too long.', author: 'Please check your name.', company: 'This name is too long.' },
  },
}

export default function ReviewPage({ token }) {
  const { data, error, retry } = useData(`/api/reviews/invitation/${token}`, 'invitation')
  const [sent, setSent] = useState(null) // le nom, une fois l'avis parti
  const invitation = data?.invitation
  const lang = invitation?.lang ?? (navigator.language?.startsWith('fr') ? 'fr' : 'en')
  const t = T[lang]
  useEffect(() => {
    document.documentElement.lang = lang
  }, [lang])

  const screen = () => {
    if (error) return <Message title={t.down} text={t.downText}><Button as="button" type="button" size="lg" icon={null} onClick={retry}>{t.retry}</Button></Message>
    if (!data) return null
    if (sent) return <Message check focus title={t.thanks(sent)} text={t.thanksText}><Button size="lg" href="/">{t.site}</Button></Message>
    if (!invitation) return <Message title={t.gone} text={t.goneText}><Write t={t} /></Message>
    if (invitation.done) return <Message check title={t.done} text={t.doneText}><Button size="lg" href="/">{t.site}</Button><Write t={t} /></Message>
    return <Form t={t} token={token} invitation={invitation} onSent={setSent} />
  }
  return (
    <div className="min-h-screen p-2 [min-height:100svh] sm:p-3">
      <div className="relative isolate mx-auto flex max-w-[1800px] flex-col overflow-hidden rounded-[28px] [min-height:calc(100svh-1rem)] sm:rounded-[36px] sm:[min-height:calc(100svh-1.5rem)] lg:rounded-[40px]">
        <Field className="-z-10" ceiling={820} />
        <header className="px-5 pt-5 sm:px-8 sm:pt-7">
          <a href="/" className="inline-flex min-h-[44px] items-center gap-2.5 text-[15px] font-medium">
            <span className="text-[17px] font-semibold tracking-[-0.02em]">HK<span aria-hidden="true" className="text-accentink">_</span></span>
            Hermès Kongo
          </a>
        </header>
        <main className="mx-auto flex w-full max-w-[680px] flex-1 flex-col justify-center px-3 pb-12 pt-8 sm:px-6 sm:pb-20">{screen()}</main>
      </div>
    </div>
  )
}

const title = 'text-balance break-words text-[clamp(2.1rem,6vw,3.25rem)] font-medium leading-[1.06] tracking-[-0.04em]'

function Message({ title: words, text, check, focus, children }) {
  const ref = useRef(null)
  // Apres l'envoi, la page vient de raccourcir : on y ramene l'ecran, et la lecture d'ecran.
  useEffect(() => {
    if (!focus) return
    ref.current.focus({ preventScroll: true })
    scrollTo(0, 0)
  }, [focus])
  return (
    <div className="flex flex-col items-center px-2 text-center">
      {check && (
        <span className="appear mb-6 grid h-14 w-14 place-items-center rounded-full bg-card text-accentink shadow-tile"><Icon name="check" className="h-6 w-6" width={2.25} /></span>
      )}
      <h1 ref={ref} tabIndex={-1} className={`appear max-w-full outline-none ${title}`} style={{ animationDelay: '80ms' }}>{words}</h1>
      <p className="appear mt-4 max-w-[440px] text-pretty text-[17px] leading-relaxed text-ink/75" style={{ animationDelay: '160ms' }}>{text}</p>
      <div className="appear mt-8 flex flex-wrap justify-center gap-2" style={{ animationDelay: '240ms' }}>{children}</div>
    </div>
  )
}

const Write = ({ t }) => (
  <Button size="lg" tone="white" icon={null} href={content.identity.whatsapp.url} target="_blank" rel="noreferrer">
    <WhatsAppGlyph className="h-[18px] w-[18px] text-[#1FAF57]" /> {t.write}
  </Button>
)

function Form({ t, token, invitation, onSent }) {
  const [rating, setRating] = useState(invitation.rating)
  const [quote, setQuote] = useState(invitation.quote)
  const [sending, setSending] = useState(false)
  const [error, setError] = useState(null) // { text, field }
  const form = useRef(null)

  const onSubmit = async (e) => {
    e.preventDefault()
    if (sending) return
    const { author, company } = Object.fromEntries([...new FormData(form.current)].map(([k, v]) => [k, String(v).trim()]))
    setSending(true)
    setError(null)
    const res = await sendReview(token, { quote: quote.trim(), rating, author, company })
    setSending(false)
    if (res.ok) return onSent(author)
    // Deja envoye ailleurs, ou lien remplace : la page se met a jour toute seule.
    if (res.status === 404 || res.status === 409) return location.reload()
    setError({ text: t.errors ? t.errors[res.field] ?? t.failed : res.error || t.failed, field: res.field })
    form.current?.elements[res.field]?.focus?.()
  }

  const at = ['quote', 'author', 'company'].includes(error?.field) ? error.field : 'form'
  const wrong = (name) => (error && at === name ? { 'aria-invalid': true, 'aria-describedby': 'r-error' } : {})
  const problem = (name) => error && at === name && <p id="r-error" role="alert" className="mt-2 text-pretty text-sm font-medium leading-relaxed text-danger">{error.text}</p>
  return (
    <>
      <div className="px-2 text-center">
        <h1 className={`appear ${title}`}>{t.title}</h1>
        <p className="appear mx-auto mt-4 max-w-[480px] text-pretty break-words text-[17px] leading-relaxed text-ink/75 sm:text-lg" style={{ animationDelay: '80ms' }}>{t.hello(invitation.author, invitation.project)}</p>
      </div>
      <div className="appear mt-9 rounded-[26px] border border-white/60 bg-white/35 p-2 shadow-window backdrop-blur-md dark:border-white/10 dark:bg-white/[0.06] sm:rounded-[30px] sm:p-3" style={{ animationDelay: '160ms' }}>
        <form ref={form} onSubmit={onSubmit} onInput={(e) => error?.field === e.target.name && setError(null)} className="grid grid-cols-1 gap-6 rounded-[18px] border border-ink/[0.06] bg-card p-5 sm:grid-cols-2 sm:p-8">
          <Rating t={t} value={rating} onChange={setRating} />
          <div className="sm:col-span-2">
            <label htmlFor="r-quote" className={label}>{t.quote}</label>
            <textarea id="r-quote" name="quote" required rows={6} maxLength={3000} value={quote} onChange={(e) => setQuote(e.target.value)} placeholder={t.hint} className={`${field} resize-y py-3 leading-relaxed`} {...wrong('quote')} />
            {problem('quote')}
          </div>
          <div className="min-w-0">
            <label htmlFor="r-author" className={label}>{t.name}</label>
            <input id="r-author" name="author" required maxLength={80} autoComplete="name" defaultValue={invitation.author} className={`${field} min-h-[48px]`} {...wrong('author')} />
            {problem('author')}
          </div>
          <div className="min-w-0">
            <label htmlFor="r-company" className={label}>{t.company} <span className="font-normal text-soft">{t.optional}</span></label>
            <input id="r-company" name="company" maxLength={80} autoComplete="organization" defaultValue={invitation.company} className={`${field} min-h-[48px]`} {...wrong('company')} />
            {problem('company')}
          </div>
          <div className="sm:col-span-2">
            {problem('form') && <div className="mb-4">{problem('form')}</div>}
            <Button as="button" type="submit" size="lg" icon={sending ? null : 'arrow'} aria-disabled={sending} className="w-full aria-disabled:opacity-60">{sending ? t.sending : t.send}</Button>
            <p className="mt-4 text-pretty text-sm leading-relaxed text-soft">{t.consent}</p>
          </div>
        </form>
      </div>
    </>
  )
}

/* Cinq etoiles : de vrais boutons radio. Toucher la note choisie la retire. */
function Rating({ t, value, onChange }) {
  const [hover, setHover] = useState(0)
  const shown = hover || value
  return (
    <fieldset className="min-w-0 sm:col-span-2">
      <legend className={label}>{t.rating} <span className="font-normal text-soft">{t.optional}</span></legend>
      <div className="-ml-1.5 flex w-fit" onPointerLeave={() => setHover(0)}>
        {[1, 2, 3, 4, 5].map((n) => (
          <label key={n} onPointerEnter={(e) => e.pointerType === 'mouse' && setHover(n)} className="relative cursor-pointer">
            <input type="radio" name="rating" value={n} checked={value === n} onChange={() => onChange(n)} onClick={() => value === n && onChange(0)} aria-label={t.star(n)} className="peer sr-only" />
            <span className="grid h-12 w-12 place-items-center rounded-xl transition-transform duration-200 active:scale-90 peer-focus-visible:ring-2 peer-focus-visible:ring-accent">
              <Star className={`h-8 w-8 transition-colors duration-200 ${n <= shown ? 'fill-accent' : 'fill-ink/20'}`} />
            </span>
          </label>
        ))}
      </div>
    </fieldset>
  )
}
