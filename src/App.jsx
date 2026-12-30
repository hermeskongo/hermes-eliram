/*
  DIRECTION (29/12/2026) — « LA FENETRE »
  Un produit logiciel presente comme un produit logiciel. L'accueil est un grand
  cadre arrondi ou une lumiere bleue monte derriere une grille ; dans une
  fenetre, le code s'ecrit et l'interface se construit. Ensuite : fond
  blanc, cartes gris clair tres arrondies, une seule police (Geist), titres
  centres. Le mouvement montre le travail : cartes qui s'empilent, petites
  interfaces qui s'animent, chiffres qui comptent.
*/
import Header from './components/Header'
import Footer from './components/Footer'
import WhatsAppButton from './components/WhatsApp'
import { INVITATION, PROJECT } from './data'
import SmoothScroll from './motion/SmoothScroll'
import ProjectPage from './pages/ProjectPage'
import ReviewPage from './pages/ReviewPage'
import Hero from './sections/Hero'
import Projects from './sections/Projects'
import Services from './sections/Services'
import Expertise from './sections/Expertise'
import Numbers from './sections/Numbers'
import Testimonials from './sections/Testimonials'
import About from './sections/About'
import Parcours from './sections/Parcours'
import Contact from './sections/Contact'

const Home = () => (
  <>
    <Hero />
    <Projects />
    <Services />
    <Expertise />
    <Numbers />
    <Testimonials />
    <About />
    <Parcours />
  </>
)

export default function App() {
  if (INVITATION) return <ReviewPage token={INVITATION} />
  return (
    <SmoothScroll>
      <a
        href={PROJECT ? '#projet' : '#work'}
        className="sr-only focus:not-sr-only focus:fixed focus:left-5 focus:top-5 focus:z-[60] focus:rounded-full focus:bg-ink focus:px-5 focus:py-3 focus:text-sm focus:text-onink"
      >
        Aller au contenu
      </a>
      <Header />
      <main>
        {PROJECT ? <ProjectPage slug={PROJECT} /> : <Home />}
        <Contact />
      </main>
      <Footer />
      <WhatsAppButton />
    </SmoothScroll>
  )
}
