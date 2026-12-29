import { app } from '../../server/app'
import type { Bindings } from '../../server/env'

// Porte d'entrée unique : Cloudflare envoie tout /api/* ici, Hono fait le reste.
export const onRequest: PagesFunction<Bindings> = (context) =>
  app.fetch(context.request, context.env, {
    waitUntil: (promise) => context.waitUntil(promise),
    passThroughOnException: () => context.passThroughOnException(),
    props: {},
  })
