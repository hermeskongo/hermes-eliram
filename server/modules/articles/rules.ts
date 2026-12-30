import { z } from 'zod'
import { slug } from '../../core/slug'
import { image, line, paragraph } from '../../core/text'
import { TOPICS } from '../../db/schema'

const BODY_MAX = 60_000 // une dizaine de milliers de mots
const title = line(120).pipe(z.string().min(1, 'Donnez un titre à l’article.'))

/* Le texte garde ses tabulations et ses retraits : ils comptent dans du code. */
const body = z
  .string()
  .transform((s) => s.replace(/\r\n?/g, '\n').replace(/[\u0000-\u0008\u000b-\u001f\u007f]/g, '').replace(/^\s*\n/, '').trimEnd())
  .pipe(z.string().max(BODY_MAX, `Ce texte dépasse ${BODY_MAX.toLocaleString('fr-FR')} caractères.`))

export const newArticle = z.object({ title })

/* L'ordre des champs est celui de la base : deux contenus identiques s'écrivent pareil. */
export const articleContent = z.object({ title, summary: paragraph(300), topic: z.enum(TOPICS, 'Rubrique inconnue.'), cover: image.or(z.literal('')), body })
export const articleForm = z.object({ slug, content: articleContent })
