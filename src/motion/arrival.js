import { useEffect } from 'react'

/*
  Ou commence la page. Avec une ancre (/#avis, depuis la page d'un projet), sur
  cette section ; au retour ou au rechargement, la ou on lisait. Le navigateur ne
  sait pas toujours le faire ici : au moment ou il cherche, la page n'est pas
  encore dessinee. On suit la mise en place pendant un court instant, sauf si la
  personne se met a defiler.
*/
const KEY = `scroll:${location.pathname}`
const store = (use) => {
  try {
    return use(sessionStorage)
  } catch {
    return null // navigation privee
  }
}

export function useArrival(offset) {
  useEffect(() => {
    const save = () => store((s) => s.setItem(KEY, String(Math.round(scrollY))))
    addEventListener('pagehide', save)
    return () => removeEventListener('pagehide', save)
  }, [])

  useEffect(() => {
    const type = performance.getEntriesByType('navigation')[0]?.type
    const kept = type === 'back_forward' || type === 'reload' ? store((s) => s.getItem(KEY)) : null
    const id = location.hash.slice(1)
    if (kept === null && !id) return
    const go = () => {
      const el = kept === null && document.getElementById(id)
      const y = kept !== null ? Number(kept) : el ? el.getBoundingClientRect().top + scrollY + offset : 0
      if (Math.abs(y - scrollY) > 1) scrollTo(0, y)
    }
    go()
    const watch = new ResizeObserver(go)
    watch.observe(document.body)
    const inputs = ['wheel', 'touchstart', 'pointerdown', 'keydown']
    const stop = () => {
      watch.disconnect()
      clearTimeout(end)
      inputs.forEach((name) => removeEventListener(name, stop))
    }
    const end = setTimeout(stop, 2500)
    inputs.forEach((name) => addEventListener(name, stop, { passive: true }))
    return stop
  }, [offset])
}
