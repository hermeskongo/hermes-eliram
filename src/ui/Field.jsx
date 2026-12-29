import { useEffect, useRef } from 'react'
import { useDark } from '../motion/theme'

/*
  La lumiere de fond : un degrade vivant qui monte du bas du cadre, traverse par
  une grille dont quelques cases s'allument, avec un grain tres fin.
  - `light` : accueil et contact, avec la grille ; clair ou nuit selon le theme ;
  - `glow`  : fond sombre, une lueur basse (carte « Integrer votre equipe »).
  Le dessin s'arrete hors de l'ecran, et reste fixe en « animations reduites ».
  Sans WebGL, un degrade CSS de memes couleurs prend sa place.
*/
const VERT = 'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}'
const FRAG = `
precision highp float;
uniform vec2 size; uniform float dpr, time, ceiling, rise, dark, lines;
uniform vec3 base, c1, c2, c3, spark;
float hash(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
  return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}
float flow(vec2 p){return .6*noise(p)+.28*noise(p*2.03+7.1)+.12*noise(p*4.1+3.7);}
void main(){
  vec2 px=gl_FragCoord.xy/dpr;            // pixels CSS, origine en bas
  float x=px.x/max(size.x,720.);
  float n=flow(vec2(x*2.6+time*.045,px.y/520.-time*.06));
  float side=pow(abs(px.x/size.x-.5)*2.,2.);
  float top=ceiling*rise*(.62+.62*n+.16*side);
  float h=clamp(1.-px.y/top,0.,1.);       // 1 en bas, 0 au plafond
  float g=h+(flow(vec2(x*3.4-time*.05,px.y/300.+time*.04))-.5)*.42*smoothstep(0.,.35,h);
  vec3 col=mix(base,c1,smoothstep(.0,.30,g));
  col=mix(col,c2,smoothstep(.24,.62,g));
  col=mix(col,c3,smoothstep(.58,1.05,g));
  if(dark<.5){
    float zone=smoothstep(.08,.5,h);
    vec2 q=vec2(px.x-size.x*.5,size.y-px.y)/28.;
    vec2 id=floor(q),f=abs(fract(q)-.5)*28.;
    float line=step(13.,max(f.x,f.y));
    float tw=hash(id);
    float lit=smoothstep(.94,1.,sin(time*(.25+.35*tw)+tw*60.))*step(.62,hash(id+9.7));
    col=mix(col,spark,lit*zone*.34*lines);
    col=mix(col,vec3(1.),line*(.10+.24*zone)*lines*smoothstep(0.,.12,h));
  }
  col+=(hash(gl_FragCoord.xy*.731+.5)-.5)*(dark>.5?.03:.028);
  gl_FragColor=vec4(col,1.);
}`

const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
// Du haut vers le bas du cadre. Ici et non dans le CSS : Safari peut lancer ce
// code avant que la feuille de style soit lue, et le fond serait noir.
const PALETTE = {
  light: ['#f3f3f0', '#dcecf8', '#a3d0f1', '#5aabe5'],
  night: ['#10141b', '#10273c', '#1a5a8e', '#4aa3e5'], // `light` en theme sombre
  glow: ['#0f151e', '#12385a', '#2f86cb', '#d6ecfb'],
}

export default function Field({ variant = 'light', ceiling = 640, className = '' }) {
  const ref = useRef(null)
  const seen = useRef(0) // temps passe a l'ecran, en ms : garde au changement de theme
  const dark = useDark()
  const night = dark && variant === 'light'
  const colors = PALETTE[night ? 'night' : variant]

  useEffect(() => {
    const canvas = ref.current
    const gl = canvas.getContext('webgl', { antialias: false, alpha: false, powerPreference: 'low-power' })
    if (!gl) return
    const shader = (type, src) => {
      const s = gl.createShader(type)
      gl.shaderSource(s, src)
      gl.compileShader(s)
      return s
    }
    const prog = gl.createProgram()
    gl.attachShader(prog, shader(gl.VERTEX_SHADER, VERT))
    gl.attachShader(prog, shader(gl.FRAGMENT_SHADER, FRAG))
    gl.linkProgram(prog)
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return
    gl.useProgram(prog)
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer())
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW)
    gl.enableVertexAttribArray(0)
    gl.bindAttribLocation(prog, 0, 'p')
    gl.vertexAttribPointer(gl.getAttribLocation(prog, 'p'), 2, gl.FLOAT, false, 0, 0)
    const u = (n) => gl.getUniformLocation(prog, n)
    colors.forEach((c, i) => gl.uniform3fv(u(['base', 'c1', 'c2', 'c3'][i]), rgb(c)))
    gl.uniform3fv(u('spark'), rgb('#ffffff'))
    gl.uniform1f(u('dark'), variant === 'glow' ? 1 : 0)
    gl.uniform1f(u('lines'), night ? 0.3 : 1)
    gl.uniform1f(u('ceiling'), ceiling)
    const uTime = u('time')
    const uRise = u('rise')

    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    let raf = 0
    let last = 0
    const draw = () => {
      const t = seen.current / 1000
      gl.uniform1f(uTime, 20 + t)
      gl.uniform1f(uRise, still ? 1 : 1 - 0.55 * Math.pow(1 - Math.min(1, t / 2.2), 3))
      gl.drawArrays(gl.TRIANGLES, 0, 3)
    }
    const loop = (now) => {
      raf = requestAnimationFrame(loop)
      if (last && now - last < 30) return // ~30 images/s suffisent a un mouvement aussi lent
      seen.current += last ? Math.min(100, now - last) : 0
      last = now
      draw()
    }
    const resize = () => {
      const w = canvas.clientWidth
      const h = canvas.clientHeight
      if (!w || !h) return
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5)
      canvas.width = Math.round(w * dpr)
      canvas.height = Math.round(h * dpr)
      gl.viewport(0, 0, canvas.width, canvas.height)
      gl.uniform1f(u('dpr'), dpr)
      gl.uniform2f(u('size'), w, h)
      draw()
      canvas.style.opacity = 1
    }
    const ro = new ResizeObserver(resize)
    ro.observe(canvas)
    const io = new IntersectionObserver(([e]) => {
      cancelAnimationFrame(raf)
      last = 0
      if (e.isIntersecting && !still) raf = requestAnimationFrame(loop)
    })
    io.observe(canvas)
    return () => {
      cancelAnimationFrame(raf)
      ro.disconnect()
      io.disconnect()
    }
  }, [variant, ceiling, colors, night])

  const [b, a1, a2, a3] = colors
  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none absolute inset-0 overflow-hidden ${className}`}
      style={{ background: `linear-gradient(to top, ${a3}, ${a2} ${ceiling * 0.3}px, ${a1} ${ceiling * 0.6}px, ${b} ${ceiling}px)` }}
    >
      <canvas ref={ref} className="absolute inset-0 h-full w-full opacity-0 transition-opacity duration-700" />
    </div>
  )
}
