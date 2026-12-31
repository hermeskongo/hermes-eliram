import type { Bindings } from '../env'
import { settle } from './backup'
import { AppError } from './errors'

/*
  Un contenu publié par versions (le profil, les sections de l'accueil) : la version la
  plus récente est en ligne, les autres permettent de revenir en arrière. Le brouillon
  porte ce qui n'est pas encore en ligne. Chaque module dit seulement où c'est rangé.
*/
export type Version<C> = { id: number; publishedAt: Date; content: C }
type Place<C> = {
  read: (env: Bindings, versions: number) => Promise<{ draft: C | null; history: Version<C>[] }> // la plus récente d'abord
  saveDraft: (env: Bindings, draft: C | null) => Promise<unknown>
  /* D'un seul coup : la nouvelle version en ligne, le brouillon effacé, et au plus `kept` versions gardées. */
  add: (env: Bindings, content: C, kept: number) => Promise<unknown>
  /* La copie de secours et le ménage, quand ce qui est en ligne ou gardé a changé. */
  after: (env: Bindings) => Promise<void>[]
}

const KEPT = 11 // la version en ligne, et dix pour revenir en arrière
const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b)

export function versioned<C>(place: Place<C>) {
  const latest = async (env: Bindings, versions: number) => {
    const { draft, history } = await place.read(env, versions)
    const live = history[0]
    if (!live) throw new Error('Ce contenu n’est pas dans la base : migrations à appliquer.')
    return { draft, live, history }
  }
  const publish = async (env: Bindings, content: C) => {
    await place.add(env, content, KEPT)
    await settle(...place.after(env))
  }
  return {
    latest,
    publish,
    /* Ce que montre l'écran : en ligne, en brouillon, et les versions où revenir. */
    async screen(env: Bindings) {
      const { draft, live, history } = await latest(env, KEPT)
      return { live, draft, previous: history.slice(1).filter((v) => !same(v.content, live.content)) }
    },
    async save(env: Bindings, content: C) {
      const { live } = await latest(env, 1)
      await place.saveDraft(env, same(content, live.content) ? null : content)
    },
    async drop(env: Bindings) {
      await place.saveDraft(env, null)
      await settle(...place.after(env))
    },
    async restore(env: Bindings, id: string) {
      const { draft, history } = await latest(env, KEPT)
      if (draft) throw new AppError(409, 'Publiez ou abandonnez d’abord vos modifications.')
      const version = history.find((v) => String(v.id) === id)
      if (!version) throw new AppError(404, 'Cette version n’existe plus.')
      await publish(env, version.content)
    },
  }
}

export type Versioned<C> = ReturnType<typeof versioned<C>>
