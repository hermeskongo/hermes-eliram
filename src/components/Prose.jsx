import { useEffect, useState } from 'react'

/* Le texte d'un article. Les blocs viennent de server/modules/articles/text.ts : le
   site ne recoit jamais de HTML a inserer. */
const isOut = (href) => /^https?:/i.test(href)

const Words = ({ c }) =>
  c.map((x, i) => {
    if (typeof x === 'string') return x
    switch (x.t) {
      case 'b':
        return <strong key={i} className="font-semibold text-ink"><Words c={x.c} /></strong>
      case 'i':
        return <em key={i}><Words c={x.c} /></em>
      case 's':
        return <del key={i}><Words c={x.c} /></del>
      case 'br':
        return <br key={i} />
      case 'code':
        return <code key={i} className="rounded-md bg-muted px-1.5 py-0.5 font-mono text-[0.86em] text-ink [overflow-wrap:anywhere]">{x.text}</code>
      default:
        return (
          <a key={i} href={x.href} {...(isOut(x.href) && { target: '_blank', rel: 'noreferrer' })} className="text-accentink underline decoration-accentink/35 underline-offset-4 transition-colors duration-200 [overflow-wrap:anywhere] hover:decoration-accentink">
            <Words c={x.c} />
          </a>
        )
    }
  })

/* Les couleurs du code, sur le panneau sombre des deux themes. Une famille absente reste blanche. */
const COLORS = {
  'text-[#92CAF3]': 'keyword built_in tag name selector-tag section',
  'text-[#A5DBA8]': 'string regexp addition symbol',
  'text-[#F4BE8A]': 'number literal template-variable variable',
  'text-[#D2B8F7]': 'title type',
  'text-[#86D9D2]': 'attr attribute property meta selector-class selector-id selector-attr selector-pseudo',
  'text-[#96A1B0]': 'comment quote doctag',
  'text-[#FFA9A9]': 'deletion',
  'text-white': 'subst',
}
const COLOR = Object.fromEntries(Object.entries(COLORS).flatMap(([color, names]) => names.split(' ').map((name) => [`hljs-${name}`, color])))
const Pieces = ({ c }) => c.map((x, i) => (typeof x === 'string' ? x : <span key={i} className={x.cls.map((name) => COLOR[name]).find(Boolean)}><Pieces c={x.c} /></span>))

function Code({ lang, text }) {
  const [copied, setCopied] = useState(false)
  const [painted, setPainted] = useState(null)
  useEffect(() => {
    let live = true
    setPainted(null)
    // Sans les couleurs (langue inconnue, reseau coupe), le code se lit quand meme.
    if (lang) import('../ui/highlight').then(({ highlight }) => live && setPainted(highlight(lang.toLowerCase(), text))).catch(() => {})
    return () => { live = false }
  }, [lang, text])
  useEffect(() => {
    if (!copied) return
    const timer = setTimeout(() => setCopied(false), 2000)
    return () => clearTimeout(timer)
  }, [copied])
  return (
    <div className="overflow-hidden rounded-[20px] bg-night text-white">
      <div className="flex h-11 items-center justify-between pl-5 pr-1.5 text-[13px] text-white/60">
        <span className="min-w-0 truncate font-mono">{lang}</span>
        <button type="button" onClick={() => navigator.clipboard?.writeText(text).then(() => setCopied(true), () => {})} className="h-11 shrink-0 rounded-full px-3.5 font-medium transition-colors duration-200 hover:text-white">
          <span role="status">{copied ? 'Copié' : 'Copier'}</span>
        </button>
      </div>
      <pre tabIndex={0} className="overflow-x-auto px-5 pb-5 font-mono text-[13px] leading-[1.7] [tab-size:2] sm:text-sm sm:leading-[1.7]"><code>{painted ? <Pieces c={painted} /> : text}</code></pre>
    </div>
  )
}

function Picture({ src, alt, w, h }) {
  return (
    <figure>
      {/* Avec ses dimensions, l'image garde sa place : le texte ne saute pas quand elle arrive. */}
      <div className="relative mx-auto max-w-full overflow-hidden rounded-[20px] bg-muted ring-1 ring-ink/[0.06]" style={w ? { aspectRatio: `${w} / ${h}`, width: w } : undefined}>
        <img src={src} alt={alt} loading="lazy" decoding="async" className={w ? 'absolute inset-0 h-full w-full object-cover' : 'block w-full'} />
      </div>
      {alt && <figcaption className="mt-3 text-pretty text-center text-sm text-soft">{alt}</figcaption>}
    </figure>
  )
}

const title = 'text-balance break-words font-medium text-ink'
const GAP = { h2: 'mt-12 first:mt-0', h3: 'mt-9 first:mt-0', code: 'mt-7', img: 'mt-9', quote: 'mt-7', table: 'mt-7', hr: 'my-12' }

function Block({ b }) {
  switch (b.t) {
    case 'h2':
      return <h2 className={`${title} text-[1.625rem] leading-[1.2] tracking-[-0.03em] sm:text-[1.875rem]`}><Words c={b.c} /></h2>
    case 'h3':
      return <h3 className={`${title} text-xl leading-[1.3] tracking-[-0.02em] sm:text-[1.375rem]`}><Words c={b.c} /></h3>
    case 'p':
      return <p className="text-pretty break-words"><Words c={b.c} /></p>
    case 'ul':
    case 'ol': {
      const List = b.t
      return (
        <List start={b.start} className={`space-y-2.5 pl-6 marker:text-soft ${b.t === 'ul' ? 'list-disc' : 'list-decimal'}`}>
          {b.items.map((item, i) => <li key={i} className="pl-1.5"><Prose blocks={item} tight /></li>)}
        </List>
      )
    }
    case 'quote':
      return <blockquote className="border-l-2 border-accent pl-5 text-ink sm:pl-6"><Prose blocks={b.c} tight /></blockquote>
    case 'code':
      return <Code {...b} />
    case 'img':
      return <Picture {...b} />
    case 'table':
      return (
        <div tabIndex={0} className="overflow-x-auto rounded-[20px] bg-muted px-2 py-1">
          <table className="w-full text-left text-[15px] leading-snug">
            <thead><tr>{b.head.map((c, i) => <th key={i} className="px-3 py-3 font-medium text-ink"><Words c={c} /></th>)}</tr></thead>
            <tbody>{b.rows.map((row, i) => <tr key={i} className="border-t border-line">{row.map((c, j) => <td key={j} className="min-w-[120px] px-3 py-3 align-top"><Words c={c} /></td>)}</tr>)}</tbody>
          </table>
        </div>
      )
    default:
      return <hr className="border-line" />
  }
}

export default function Prose({ blocks, tight = false }) {
  return blocks.map((b, i) => <div key={i} className={`min-w-0 ${tight ? 'mt-2.5 first:mt-0' : (GAP[b.t] ?? 'mt-5 first:mt-0')}`}><Block b={b} /></div>)
}

export const proseText = 'text-[17px] leading-[1.75] text-ink/80 sm:text-lg sm:leading-[1.75]'
