import { Lexer, type Token, type Tokens } from 'marked'
import { isWebUrl, typeset } from '../../core/text'

/*
  Le texte d'un article s'écrit avec des signes simples (Markdown) : « ## » pour un
  titre, « - » pour une liste… Ici il devient une suite de blocs que le site dessine
  (src/components/Prose.jsx). Jamais de HTML : une balise tapée reste du texte.
  L'aperçu de l'espace privé passe par les mêmes fonctions.
*/
export type Inline = string | { t: 'b' | 'i' | 's'; c: Inline[] } | { t: 'code'; text: string } | { t: 'a'; href: string; c: Inline[] } | { t: 'br' }
export type Block =
  | { t: 'h2' | 'h3' | 'p'; c: Inline[] }
  | { t: 'ul' | 'ol'; start?: number; items: Block[][] }
  | { t: 'quote'; c: Block[] }
  | { t: 'code'; lang: string; text: string }
  | { t: 'img'; src: string; alt: string; w?: number; h?: number }
  | { t: 'table'; head: Inline[][]; rows: Inline[][][] }
  | { t: 'hr' }

/* Nos images seulement : celle d'un autre site pourrait disparaître, ou suivre les lecteurs. */
const IMAGE = /^(\/images\/[0-9a-f]{32}\.jpg|\/projects\/[a-z0-9-]+\.(?:webp|jpg))(?:#(\d{1,5})x(\d{1,5}))?$/
const isSafe = (href: string) => isWebUrl(href) || /^mailto:[^\s]+@[^\s]+$/i.test(href) || /^(\/(?!\/)|#)[^\s]*$/.test(href)

const link = (href: string, c: Inline[]): Inline[] => (isSafe(href) ? [{ t: 'a', href, c }] : c)

const inline = (tokens: Token[] = []): Inline[] =>
  tokens.flatMap((token): Inline[] => {
    const t = token as Tokens.Generic
    switch (t.type) {
      case 'strong':
        return [{ t: 'b', c: inline(t.tokens) }]
      case 'em':
        return [{ t: 'i', c: inline(t.tokens) }]
      case 'del':
        return [{ t: 's', c: inline(t.tokens) }]
      case 'codespan':
        return [{ t: 'code', text: t.text }]
      case 'br':
        return [{ t: 'br' }]
      case 'link':
        return link(t.href, inline(t.tokens))
      case 'image':
        return link(t.href, [t.text || t.href])
      case 'text':
        return t.tokens ? inline(t.tokens) : [typeset(t.text)]
      case 'escape':
        return [t.text]
      default:
        return [t.raw]
    }
  })

/* Un paragraphe. Les images qu'il contient deviennent des blocs à elles seules. */
function paragraph(tokens: Token[] = []): Block[] {
  const blocks: Block[] = []
  let words: Token[] = []
  const flush = () => {
    const c = inline(words)
    while (typeof c[0] === 'object' && c[0].t === 'br') c.shift()
    if (c.some((x) => typeof x !== 'string' || x.trim())) blocks.push({ t: 'p', c })
    words = []
  }
  for (const token of tokens) {
    const found = token.type === 'image' && IMAGE.exec((token as Tokens.Image).href)
    if (!found) {
      words.push(token)
      continue
    }
    flush()
    const [, src, w, h] = found
    blocks.push({ t: 'img', src: src!, alt: (token as Tokens.Image).text, ...(Number(w) && Number(h) && { w: Number(w), h: Number(h) }) })
  }
  flush()
  return blocks
}

const block = (tokens: Token[]): Block[] =>
  tokens.flatMap((token): Block[] => {
    const t = token as Tokens.Generic
    switch (t.type) {
      case 'space':
      case 'def':
      case 'checkbox':
        return []
      case 'heading': // le titre de la page est le seul de premier rang
        return [{ t: t.depth > 2 ? 'h3' : 'h2', c: inline(t.tokens) }]
      case 'paragraph':
      case 'text':
        return paragraph(t.tokens ?? [token])
      case 'list':
        return [{ t: t.ordered ? 'ol' : 'ul', ...(t.ordered && t.start !== 1 && { start: Number(t.start) }), items: (t as Tokens.List).items.map((item) => block(item.tokens)) }]
      case 'blockquote':
        return [{ t: 'quote', c: block(t.tokens ?? []) }]
      case 'code':
        return [{ t: 'code', lang: (t.lang ?? '').split(/\s/)[0]!, text: t.text }]
      case 'table':
        return [{ t: 'table', head: (t as Tokens.Table).header.map((x) => inline(x.tokens)), rows: (t as Tokens.Table).rows.map((row) => row.map((x) => inline(x.tokens))) }]
      case 'hr':
        return [{ t: 'hr' }]
      default:
        return [{ t: 'p', c: [t.raw.trim()] }]
    }
  })

export const toBlocks = (body: string): Block[] => block(new Lexer({ gfm: true, breaks: true }).lex(body))

/* Temps de lecture, à 200 mots la minute. Le code se parcourt : il ne compte pas. */
export const minutesOf = (body: string): number => Math.max(1, Math.round((body.replace(/```[\s\S]*?(```|$)/g, '').match(/[\p{L}\p{N}]+(?:['’-][\p{L}\p{N}]+)*/gu)?.length ?? 0) / 200))

/* Les images d'un texte, pour ne pas les effacer (modules/files). */
export const imagesOf = (body: string): string[] => body.match(/\/images\/[0-9a-f]{32}\.jpg/g) ?? []
