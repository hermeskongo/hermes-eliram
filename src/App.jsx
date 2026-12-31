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
import { ARTICLE, ARTICLES, HOME, INVITATION, preview, PROJECT } from './data'
import SmoothScroll from './motion/SmoothScroll'
import ArticlePage from './pages/ArticlePage'
import ArticlesPage from './pages/ArticlesPage'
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
import Articles from './sections/Articles'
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
    <Articles />
  </>
)

/* « /?apercu=services », en etant connecte : les modifications pas encore publiees. */
const Preview = () => (
  <p className="fixed bottom-[max(1rem,env(safe-area-inset-bottom))] left-4 z-[25] flex min-h-[48px] max-w-[calc(100vw-6rem)] items-center gap-3 rounded-full bg-night px-5 text-sm font-medium leading-tight text-white shadow-window ring-1 ring-white/10 sm:left-6">
    Aperçu, visible par vous seul
    <a href={`/admin#${preview}`} className="py-3 text-white/70 underline underline-offset-4 hover:text-white">Fermer</a>
  </p>
)

export default function App() {
  if (INVITATION) return <ReviewPage token={INVITATION} />
  return (
    <SmoothScroll>
      <a
        href={HOME ? '#contenu' : '#work'}
        className="sr-only focus:not-sr-only focus:fixed focus:left-5 focus:top-5 focus:z-[60] focus:rounded-full focus:bg-ink focus:px-5 focus:py-3 focus:text-sm focus:text-onink"
      >
        Aller au contenu
      </a>
      <Header />
      <main>
        {PROJECT ? <ProjectPage slug={PROJECT} /> : ARTICLE ? <ArticlePage slug={ARTICLE} /> : ARTICLES ? <ArticlesPage /> : <Home />}
        <Contact />
      </main>
      <Footer />
      <WhatsAppButton />
      {preview && <Preview />}
    </SmoothScroll>
  )
}
