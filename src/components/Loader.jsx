import { useEffect, useState } from 'react'
import { finishIntro } from '../motion/intro'
import { useLenis } from '../motion/SmoothScroll'
import TagIntro from './TagIntro'

/*
  L'ecran d'ouverture : il bloque le defilement, attend la police, puis laisse
  la balise </> (TagIntro) jouer et devoiler la page. Un clic la passe ;
  « animations reduites » la saute.
*/
export default function Loader() {
  const [on, setOn] = useState(true)
  const [ready, setReady] = useState(false)
  const lenis = useLenis()

  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setOn(false)
      finishIntro()
      return
    }
    let started = false
    const go = () => {
      if (started) return
      started = true
      setReady(true)
    }
    // la balise se mesure sur sa police : on l'attend (au plus 1 s)
    document.fonts?.ready.then(go)
    const t = setTimeout(go, 1000)
    return () => clearTimeout(t)
  }, [])

  // La page ne defile pas tant que l'ouverture est la.
  useEffect(() => {
    document.documentElement.style.overflow = on ? 'hidden' : ''
    if (lenis) on ? lenis.stop() : lenis.start()
  }, [on, lenis])

  // Securite : rien ne reste bloque si l'ouverture coince.
  useEffect(() => {
    const t = setTimeout(() => {
      finishIntro()
      setOn(false)
    }, 8000)
    return () => clearTimeout(t)
  }, [])

  if (!on) return null
  const close = () => {
    finishIntro()
    setOn(false)
  }

  return (
    <div className="fixed inset-0 z-[100] overflow-hidden" onClick={close} aria-hidden="true">
      {ready ? <TagIntro reveal={finishIntro} done={() => setOn(false)} /> : <div className="absolute inset-0 bg-cocoa" />}
    </div>
  )
}
