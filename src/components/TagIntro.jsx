import { useEffect, useRef } from 'react'
import { animate, motion, useAnimationControls } from 'framer-motion'

/*
  L'ouverture du site : la balise </>. Aucun choc, tout glisse.
  1. « < » et « > » apparaissent en douceur et glissent l'un vers l'autre ;
  2. la barre « / » se pose entre eux en pivotant d'un quart de tour ;
  3. sans temps mort, le « / » s'ouvre comme une fenetre sur le site et grandit
     d'un mouvement continu jusqu'a remplir l'ecran, pendant que les chevrons
     s'ecartent et s'effacent. L'accueil joue son entree a travers la fenetre.
*/
// Memes valeurs que tailwind.config.js (cocoa, sand, clay).
const COCOA = '#0E2236'
const SAND = '#E6EEF5'
const CLAY = '#54A4DD'
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
// Taille de la balise : suit la largeur de la fenetre.
const bigSize = () => Math.round(Math.min(208, Math.max(84, window.innerWidth * 0.24)))

// Le dessin exact d'un signe dans une boite donnee (pas la boite elle-meme), en pixels d'ecran.
function inkRect(el, ch, r) {
  const cs = getComputedStyle(el)
  const ctx = document.createElement('canvas').getContext('2d')
  ctx.font = `${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`
  const m = ctx.measureText(ch)
  const fsz = parseFloat(cs.fontSize)
  const asc = m.fontBoundingBoxAscent ?? fsz * 0.8
  const desc = m.fontBoundingBoxDescent ?? fsz * 0.2
  const baseline = r.top + (r.height - (asc + desc)) / 2 + asc
  return {
    left: r.left - m.actualBoundingBoxLeft,
    right: r.left + m.actualBoundingBoxRight,
    top: baseline - m.actualBoundingBoxAscent,
    bottom: baseline + m.actualBoundingBoxDescent,
  }
}

const soft = [0.65, 0, 0.35, 1] // entree et sortie douces
const glide = [0.22, 1, 0.36, 1] // arrivee qui ralentit longuement

export default function TagIntro({ reveal, done }) {
  const left = useAnimationControls()
  const right = useAnimationControls()
  const slash = useAnimationControls()
  const slashRef = useRef(null)
  const portalRef = useRef(null)
  const bgRef = useRef(null)
  const holeRef = useRef(null)
  const edgeRef = useRef(null)

  const fs = bigSize()
  const vw = window.innerWidth
  const vh = window.innerHeight

  useEffect(() => {
    let alive = true
    ;(async () => {
      // la page finit de se construire sur l'ecran brun encore immobile : rien ne saccade au depart
      await sleep(180)
      if (!alive) return
      // 1. les chevrons apparaissent, ecartes, puis glissent l'un vers l'autre
      left.start({ opacity: 1, x: -fs * 0.18, transition: { duration: 0.95, ease: glide } })
      right.start({ opacity: 1, x: fs * 0.18, transition: { duration: 0.95, ease: glide } })
      await sleep(350)
      if (!alive) return

      // 2. la barre se pose en pivotant ; les chevrons finissent de se rapprocher
      const SLASH = 0.95
      const settle = { duration: SLASH, ease: [0.45, 0, 0.25, 1] }
      slash.start({ opacity: 1, rotate: 0, scale: 1, transition: settle })
      left.start({ x: 0, transition: settle })
      right.start({ x: 0, transition: settle })
      // la fenetre part juste avant que la barre s'arrete (il lui reste moins d'un degre) :
      // le mouvement s'enchaine sans temps mort
      await sleep(SLASH * 1000 * 0.88)
      if (!alive) return

      // 3. le portail : la forme exacte du « / » devient une fenetre sur le site.
      // On mesure sa place finale (sans la rotation qui se termine) : boite de mise en page.
      const el = slashRef.current
      const pr = el.offsetParent.getBoundingClientRect()
      const box = { left: pr.left + el.offsetLeft, top: pr.top + el.offsetTop, width: el.offsetWidth, height: el.offsetHeight }
      const ink = inkRect(el, '/', box)
      const cx = (ink.left + ink.right) / 2
      const cy = (ink.top + ink.bottom) / 2
      const h = ink.bottom - ink.top
      const sw = fs * 0.115 // epaisseur du trait
      const dx = ink.right - ink.left - sw
      const shape = (s, k) => {
        const hh = (h / 2) * s
        const hw = ((sw * k) / 2) * s
        const ox = (dx / 2) * s
        return [
          [cx + ox - hw, cy - hh],
          [cx + ox + hw, cy - hh],
          [cx - ox + hw, cy + hh],
          [cx - ox - hw, cy + hh],
        ]
          .map((p) => p.join(','))
          .join(' ')
      }
      edgeRef.current.setAttribute('points', shape(1, 1))
      holeRef.current.setAttribute('points', shape(1, 0))
      portalRef.current.style.visibility = 'visible'
      slash.start({ opacity: 0, transition: { duration: 0.15 } })
      bgRef.current.style.opacity = '0'

      // les chevrons s'ecartent et s'effacent
      left.start({ x: -vw * 0.3, opacity: 0, transition: { duration: 1.2, ease: soft } })
      right.start({ x: vw * 0.3, opacity: 0, transition: { duration: 1.2, ease: soft } })
      setTimeout(() => alive && reveal(), 200)

      // zoom a vitesse percue constante (exponentiel), sur une courbe douce
      const BIG = (Math.hypot(vw, vh) / (sw * 0.8)) * 1.6
      await animate(0, 1, {
        duration: 1.5,
        ease: [0.4, 0, 0.3, 1], // demarre sans mollesse, finit en douceur
        onUpdate: (p) => {
          if (!alive) return
          const open = Math.min(1, p / 0.35) // la fenetre s'ouvre d'abord dans le trait
          const k = 0.82 * (open * open * (3 - 2 * open))
          const s = Math.pow(BIG, p)
          edgeRef.current.setAttribute('points', shape(s, 1))
          holeRef.current.setAttribute('points', shape(s, k))
        },
      })
      if (alive) done()
    })()
    return () => {
      alive = false
    }
  }, [])

  return (
    <div className="absolute inset-0">
      <div ref={bgRef} className="absolute inset-0" style={{ background: COCOA }} />

      <svg ref={portalRef} className="absolute inset-0" width={vw} height={vh} viewBox={`0 0 ${vw} ${vh}`} style={{ visibility: 'hidden' }}>
        <defs>
          <mask id="tag-intro-hole" maskUnits="userSpaceOnUse" x="0" y="0" width={vw} height={vh}>
            <rect x="0" y="0" width={vw} height={vh} fill="white" />
            <polygon ref={holeRef} fill="black" points="0,0 0,0 0,0" />
          </mask>
        </defs>
        <g mask="url(#tag-intro-hole)">
          <rect x="0" y="0" width={vw} height={vh} fill={COCOA} />
          <polygon ref={edgeRef} fill={CLAY} points="0,0 0,0 0,0" />
        </g>
      </svg>

      <div className="absolute inset-0 grid place-items-center">
        <div className="flex items-center font-mono font-bold leading-none tracking-tight" style={{ fontSize: fs, color: SAND }}>
          <motion.span className="inline-block" initial={{ opacity: 0, x: -fs * 0.6 }} animate={left}>
            &lt;
          </motion.span>
          <motion.span
            ref={slashRef}
            className="inline-block"
            style={{ color: CLAY }}
            initial={{ opacity: 0, rotate: -90, scale: 0.7 }}
            animate={slash}
          >
            /
          </motion.span>
          <motion.span className="inline-block" initial={{ opacity: 0, x: fs * 0.6 }} animate={right}>
            &gt;
          </motion.span>
        </div>
      </div>
    </div>
  )
}
