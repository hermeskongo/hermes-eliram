import type { Hono } from 'hono'
import type { AppEnv, Bindings } from './env'

/* Relie une application Hono à Cloudflare Pages. */
export const serve =
  (app: Pick<Hono<AppEnv>, 'fetch'>): PagesFunction<Bindings> =>
  (context) =>
    app.fetch(context.request, context.env, {
      waitUntil: (promise) => context.waitUntil(promise),
      passThroughOnException: () => context.passThroughOnException(),
      props: {},
    })
