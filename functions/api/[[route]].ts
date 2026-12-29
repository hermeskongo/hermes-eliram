import { app } from '../../server/app'
import { serve } from '../../server/pages'

// Porte d'entrée de l'API : Cloudflare envoie tout /api/* ici, Hono fait le reste.
export const onRequest = serve(app)
