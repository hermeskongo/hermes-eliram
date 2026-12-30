import type { Bindings } from '../env'

/*
  La copie de secours : ce qui est publié, recopié à côté des images après chaque
  changement. Si la base ne répond plus, le site montre cette copie.
*/
export function withBackup<T>(name: string, read: (env: Bindings) => Promise<T>) {
  const key = `secours/${name}.json`
  return {
    save: async (env: Bindings): Promise<void> => void (await env.IMAGES.put(key, JSON.stringify(await read(env)))),
    read: async (env: Bindings): Promise<T> => {
      try {
        return await read(env)
      } catch (error) {
        const backup = await env.IMAGES.get(key)
        if (!backup) throw error
        console.error('Base indisponible, copie de secours utilisée.', error)
        return backup.json<T>()
      }
    },
  }
}

/* Après un changement déjà enregistré : un souci ici se lit dans le journal, il ne
   doit pas faire croire que l'enregistrement a échoué. */
export async function settle(...tasks: Promise<void>[]): Promise<void> {
  for (const result of await Promise.allSettled(tasks)) if (result.status === 'rejected') console.error(result.reason)
}
