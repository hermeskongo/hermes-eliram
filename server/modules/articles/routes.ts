import { Hono, type Context } from 'hono'
import { AppError } from '../../core/errors'
import type { AppEnv } from '../../env'
import { hasSession } from '../auth/session'
import { articlePage, articlePreview, publishedArticles } from './store'

/* La page d'un article. Avec « ?apercu », en étant connecté : la version pas encore en ligne. */
export async function findArticle(c: Context<AppEnv>, slug: string) {
  if (c.req.query('apercu') !== undefined && (await hasSession(c))) return articlePreview(c.env, slug)
  return articlePage(c.env, slug)
}

/* Le site reçoit d'habitude ces données dans la page elle-même (server/site.ts) ;
   il ne les demande ici que si elles n'y sont pas. */
export const articles = new Hono<AppEnv>()
  .get('/', async (c) => c.json({ articles: await publishedArticles(c.env) }))
  .get('/:slug', async (c) => {
    const page = await findArticle(c, c.req.param('slug'))
    if (!page) throw new AppError(404, 'Cet article n’existe pas.')
    return c.json(page)
  })
