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
export const smallBody = bodyLimit({
  maxSize: 20 * 1024,
  onError: () => {
    throw new AppError(413, 'Message trop long.')
  },
})

/* Vérifie les paramètres de l'adresse (?status=…). Ils viennent de nos pages :
   une valeur inattendue ne mérite pas de message détaillé. */
export const query = <T extends ZodType>(schema: T) =>
  zValidator('query', schema, (result) => {
    if (!result.success) throw new AppError(400, 'Demande illisible.')
  })
