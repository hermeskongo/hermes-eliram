import { zValidator } from '@hono/zod-validator'
import { bodyLimit } from 'hono/body-limit'
import type { ZodType } from 'zod'
import { AppError } from './errors'

/* Lit un corps JSON et le vérifie. La première erreur part à l'écran, avec le
   champ à corriger. */
export const jsonBody = <T extends ZodType>(schema: T) =>
  zValidator('json', schema, (result) => {
    if (result.success) return
    const issue = result.error.issues[0]
    // Un champ d'un type inattendu ne vient pas de nos pages : message générique.
    const ours = issue && issue.code !== 'invalid_type'
    throw new AppError(400, ours ? issue.message : 'Demande illisible.', ours ? issue.path.map(String).join('.') || undefined : undefined)
  })

/* Refuse un corps démesuré avant de le lire. */
export const maxBody = (kilobytes: number, message = 'Message trop long.') =>
  bodyLimit({
    maxSize: kilobytes * 1024,
    onError: () => {
      throw new AppError(413, message)
    },
  })
export const smallBody = maxBody(20)

/* Vérifie les paramètres de l'adresse (?status=…). Ils viennent de nos pages :
   une valeur inattendue ne mérite pas de message détaillé. */
export const query = <T extends ZodType>(schema: T) =>
  zValidator('query', schema, (result) => {
    if (!result.success) throw new AppError(400, 'Demande illisible.')
  })

/* L'identifiant d'une adresse (/12). Tout autre texte désigne une chose qui n'existe pas. */
export const idOf = (raw: string, notFound: () => AppError): number => {
  if (!/^\d{1,15}$/.test(raw)) throw notFound()
  return Number(raw)
}
