import { hc, type InferResponseType } from 'hono/client'
import type { AppType } from '../server/app'

/*
  Le client de l'API. Ses types viennent du serveur : si une route change, la
  vérification des types échoue ici avant la mise en ligne.
*/
const client = hc<AppType>('/')
export const api = client.api

export type RequestList = InferResponseType<typeof api.admin.requests.$get, 200>
export type Demande = RequestList['items'][number]
export type Status = Demande['status']
export type Projet = InferResponseType<typeof api.admin.projects.$get, 200>['items'][number]
export type Avis = InferResponseType<typeof api.admin.reviews.$get, 200>['items'][number]
export type ArticleLigne = InferResponseType<typeof api.admin.articles.$get, 200>['items'][number]
export type Article = InferResponseType<(typeof api.admin.articles)[':id']['$get'], 200>['item']
export type ArticleTexte = NonNullable<Article['draft']>
export type ProfilData = InferResponseType<typeof api.admin.profile.$get, 200>
export type Profil = ProfilData['live']['content']

export type ServicesData = InferResponseType<typeof api.admin.sections.services.$get, 200>
export type Services = ServicesData['live']['content']
export type ParcoursData = InferResponseType<typeof api.admin.sections.parcours.$get, 200>
export type Parcours = ParcoursData['live']['content']
export type OutilsData = InferResponseType<typeof api.admin.sections.outils.$get, 200>
export type Outils = OutilsData['live']['content']

export class ApiError extends Error {
  constructor(
    readonly status: number, // 0 : le serveur n'a pas répondu
    message: string,
    readonly field?: string // le champ à corriger
  ) {
    super(message)
  }
}

const signedOut = new Set<() => void>()
/* Prévient quand le serveur ne reconnaît plus la session. */
export function onSignedOut(fn: () => void) {
  signedOut.add(fn)
  return () => void signedOut.delete(fn)
}

/* Attend une réponse et rend ses données, ou lève une ApiError avec une phrase à
   montrer telle quelle. */
export async function call<T>(response: Promise<{ ok: boolean; status: number; json(): Promise<T> }>): Promise<T> {
  let res
  try {
    res = await response
  } catch {
    throw new ApiError(0, 'Pas de réponse. Vérifiez votre connexion.')
  }
  const body = await res.json().catch(() => null)
  if (res.ok && body !== null) return body
  if (res.status === 401) signedOut.forEach((fn) => fn())
  const { error, field } = (body ?? {}) as { error?: string; field?: string }
  throw new ApiError(res.status, error ?? 'Le service est momentanément indisponible.', field)
}

export const messageOf = (e: unknown) => (e instanceof ApiError ? e.message : 'Une erreur est survenue.')
