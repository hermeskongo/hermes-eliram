import { useCallback, useEffect, useState } from 'react'
import { messageOf } from './api'
import { replaceRoute } from './route'

type Row = { id: number; position: number }

/*
  Une liste rangée à la main (projets, avis) : la charger, déplacer, et suivre ce
  qui change dans la fiche ouverte. `fetchAll` et `saveOrder` restent les mêmes
  d'un affichage à l'autre (déclarées hors du composant).
*/
export function useList<T extends Row>(home: string, fetchAll: () => Promise<{ items: T[] }>, saveOrder: (ids: number[]) => Promise<unknown>) {
  const [items, setItems] = useState<T[]>()
  const [error, setError] = useState('')
  const [moving, setMoving] = useState(false)

  const load = useCallback(async () => {
    try {
      setItems((await fetchAll()).items)
      setError('')
    } catch (e) {
      setError(messageOf(e))
    }
  }, [fetchAll])
  useEffect(() => void load(), [load])

  const move = async (index: number, by: number) => {
    if (!items || moving) return
    const next = [...items]
    next.splice(index + by, 0, ...next.splice(index, 1))
    setItems(next)
    setMoving(true)
    try {
      await saveOrder(next.map((x) => x.id))
      setItems((all) => all?.map((x) => ({ ...x, position: next.findIndex((n) => n.id === x.id) + 1 })))
      setError('')
    } catch (e) {
      setItems(items)
      setError(messageOf(e))
    } finally {
      setMoving(false)
    }
  }
  const changed = (item: T) => setItems((all) => all?.map((x) => (x.id === item.id ? item : x)))
  const removed = (id: number) => {
    setItems((all) => all?.filter((x) => x.id !== id))
    replaceRoute(home)
  }
  const added = (item: T) => {
    setItems((all) => [item, ...(all ?? [])].sort((a, b) => a.position - b.position || a.id - b.id))
    location.hash = `${home}/${item.id}`
  }
  return { items, error, setError, load, move, changed, removed, added }
}
