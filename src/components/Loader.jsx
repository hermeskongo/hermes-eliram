import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { motion, useAnimationControls } from 'framer-motion'
import { finishIntro } from '../motion/intro'
import { useLenis } from '../motion/SmoothScroll'

const ease = [0.76, 0, 0.24, 1]
const SAND = '#EDE3D3'
const INK = '#17150f'
const CLAY = '#F08A4B'
const EMBER = '#C2410C'

const NAME = 'Hermès Kongo'
// Les lettres qui restent : le H et le K. Tout le reste se resserre et disparait.
const KEEP = new Set([0, 7])
// Largeur d'une lettre de la police mono (600/1000 em) moins l'interlettrage serre.
const ADV = '0.575em'

/*
  Pendant l'ouverture, le « HK_ » de la barre est cache : c'est le logo de
  l'ouverture qui vient s'y poser. Le drapeau vit sur <html>, pose des
  l'import du module pour qu'aucune image ne le montre en double.
*/
const setRunning = (on) => {
  if (typeof document === 'undefined') return
  if (on) document.documentElement.dataset.intro = 'running'
  else delete document.documentElement.dataset.intro
}
setRunning(true)

/*
  Ouverture : « Hermès Kongo » s'ecrit en grand, les lettres se resserrent
  jusqu'a ne laisser que « HK », le soulignement tombe et rebondit comme un
  ressort, puis « HK_ » vole se poser dans la barre pendant que les deux
  rideaux (orange, puis brun) remontent et devoilent la page.
  Une fois par chargement ; un clic la passe ; rien sous « animations reduites ».
*/
export default function Loader() {
  // wait → write → collapse → spring → fly → gone
  const [phase, setPhase] = useState('wait')
  const lenis = useLenis()
  const lockRef = useRef(null)
  const skipped = useRef(false)
  const flight = useAnimationControls()
  const order = ['wait', 'write', 'collapse', 'spring', 'fly', 'gone']
  const at = (p) => order.indexOf(phase) >= order.indexOf(p)

  // Debut : on attend la police (sinon les largeurs changent en cours de route).
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setRunning(false)
      setPhase('gone')
      finishIntro()
      return
    }
    let started = false
    const go = () => {
      if (started) return
      started = true
      // Un clic arrive parfois avant : on ne revient jamais en arriere.
      setPhase((p) => (p === 'wait' ? 'write' : p))
    }
    document.fonts?.ready.then(go)
    const t = setTimeout(go, 1000)
    return () => clearTimeout(t)
  }, [])

  // Le deroule : chaque temps declenche le suivant.
  useEffect(() => {
    const next = { write: ['collapse', 1150], collapse: ['spring', 650], spring: ['fly', 750] }[phase]
    if (!next) return
    const t = setTimeout(() => setPhase(next[0]), next[1])
    return () => clearTimeout(t)
  }, [phase])

  // La page ne defile pas tant que l'ouverture est la.
  useEffect(() => {
    const locked = phase !== 'gone'
    document.documentElement.style.overflow = locked ? 'hidden' : ''
    if (lenis) locked ? lenis.stop() : lenis.start()
  }, [phase, lenis])

  // Securite : si quelque chose coince, le logo de la barre ne reste jamais cache.
  useEffect(() => {
    const t = setTimeout(() => setRunning(false), 7000)
    return () => clearTimeout(t)
  }, [])

  // Le vol : on mesure « HK_ » (apres que les lettres se soient resserrees) et le
  // logo de la barre, puis on envoie l'un sur l'autre.
  useLayoutEffect(() => {
    if (phase !== 'fly') return
    let cancelled = false
    const done = () => {
      setRunning(false)
      setPhase('gone')
    }
    const t1 = setTimeout(() => finishIntro(), 450)
    // Si l'ouverture est passee d'un clic, les lettres finissent d'abord de se resserrer.
    const wait = skipped.current ? 750 : 0
    const t0 = setTimeout(() => requestAnimationFrame(() =>
      requestAnimationFrame(async () => {
        if (cancelled) return
        const from = lockRef.current?.getBoundingClientRect()
        const target = document.querySelector('header a[href="#top"]')?.getBoundingClientRect()
        if (!from || !target || !target.width) return done()
        await flight.start({
          x: target.left + target.width / 2 - (from.left + from.width / 2),
          y: target.top + target.height / 2 - (from.top + from.height / 2),
          scale: target.width / from.width,
          color: INK,
          transition: { duration: 1, ease },
        })
        if (!cancelled) done()
      })
    ), wait)
    return () => {
      cancelled = true
      clearTimeout(t0)
      clearTimeout(t1)
    }
  }, [phase, flight])

  if (phase === 'gone') return null
  const leaving = phase === 'fly'
  const collapsed = at('collapse')

  return (
    <>
      <div
        className="fixed inset-0 z-[100]"
        onClick={() => {
          if (leaving) return
          skipped.current = true
          setPhase('fly')
        }}
        aria-hidden="true"
      >
        {/* rideau orange, sous le brun : il part en second et laisse une trace */}
        <motion.div
          className="absolute inset-0 bg-ember"
          initial={{ y: 0 }}
          animate={{ y: leaving ? '-100%' : 0 }}
          transition={{ duration: 0.9, ease, delay: leaving ? 0.12 : 0 }}
        />
        <motion.div
          className="absolute inset-0 bg-cocoa"
          initial={{ y: 0 }}
          animate={{ y: leaving ? '-100%' : 0 }}
          transition={{ duration: 0.85, ease }}
        />
      </div>

      {/* Le logo vit au-dessus des rideaux : il traverse l'ecran pendant qu'ils montent. */}
      <div className="pointer-events-none fixed inset-0 z-[101] grid place-items-center" aria-hidden="true">
        <motion.div animate={flight} initial={{ x: 0, y: 0, scale: 1, color: SAND }}>
          <div
            ref={lockRef}
            className="flex font-mono text-[clamp(2rem,10.5vw,7.5rem)] font-bold leading-[1.2] tracking-tight"
          >
            {[...NAME].map((c, i) => {
              const keep = KEEP.has(i)
              return (
                <motion.span
                  key={i}
                  className={`inline-block ${keep ? '' : 'overflow-hidden'}`}
                  style={keep ? { clipPath: 'inset(0 -0.2em)' } : undefined}
                  initial={{ width: ADV }}
                  animate={{ width: !keep && collapsed ? '0em' : ADV }}
                  transition={{ duration: 0.6, ease }}
                >
                  <motion.span
                    className="block"
                    initial={{ y: '115%' }}
                    animate={{
                      y: at('write') ? '0%' : '115%',
                      opacity: !keep && collapsed ? 0 : 1,
                      scaleX: !keep && collapsed ? 0.2 : 1,
                    }}
                    transition={{
                      y: { duration: 0.7, delay: at('write') ? i * 0.045 : 0, ease: [0.16, 1, 0.3, 1] },
                      opacity: { duration: 0.45, ease },
                      scaleX: { duration: 0.6, ease },
                    }}
                  >
                    {c === ' ' ? '\u00a0' : c}
                  </motion.span>
                </motion.span>
              )
            })}

            {/* Le soulignement : sa place est reservee des le debut, il tombe puis rebondit. */}
            <span className="inline-block" style={{ width: ADV, clipPath: 'inset(-0.2em -0.2em -0.1em -0.2em)' }}>
              <motion.span
                className="block"
                style={{ transformOrigin: '50% 88%' }}
                initial={{ y: '-150%', opacity: 0, scaleY: 1.5, color: CLAY }}
                animate={
                  at('spring')
                    ? {
                        y: ['-150%', '0%', '-16%', '0%'],
                        opacity: [0, 1, 1, 1],
                        scaleY: [1.5, 0.5, 1.1, 1],
                        color: leaving ? EMBER : CLAY,
                      }
                    : { y: '-150%', opacity: 0, scaleY: 1.5, color: CLAY }
                }
                transition={{
                  y: { duration: 0.7, times: [0, 0.45, 0.72, 1], ease: 'easeOut' },
                  opacity: { duration: 0.7, times: [0, 0.1, 0.2, 1] },
                  scaleY: { duration: 0.7, times: [0, 0.45, 0.72, 1], ease: 'easeOut' },
                  color: { duration: 1, ease },
                }}
              >
                _
              </motion.span>
            </span>
          </div>
        </motion.div>
      </div>
    </>
  )
}
