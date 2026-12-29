import type { ErrorHandler, NotFoundHandler } from 'hono'
import { HTTPException } from 'hono/http-exception'
import type { AppEnv } from '../env'

type Status = 400 | 401 | 403 | 404 | 409 | 413 | 415 | 429

/* Une erreur prévue : son message est écrit pour la personne qui lit l'écran.
   `field` désigne le champ du formulaire à corriger. */
export class AppError extends Error {
  constructor(
    readonly status: Status,
    message: string,
    readonly field?: string
  ) {
    super(message)
  }
}

export type ErrorBody = { error: string; field?: string }

/* Toute autre erreur est un bug ou une panne : le détail va dans le journal,
   jamais à l'écran. */
export const onError: ErrorHandler<AppEnv> = (err, c) => {
  if (err instanceof AppError) return c.json<ErrorBody>({ error: err.message, field: err.field }, err.status)
  // Une demande que Hono n'a pas pu lire (JSON abîmé) : faute de l'appelant, pas une panne.
  if (err instanceof HTTPException && err.status < 500) return c.json<ErrorBody>({ error: 'Demande illisible.' }, err.status)
  console.error(err)
  return c.json<ErrorBody>({ error: 'Le service est momentanément indisponible.' }, 500)
}

export const onNotFound: NotFoundHandler<AppEnv> = (c) => c.json<ErrorBody>({ error: 'Adresse inconnue.' }, 404)
