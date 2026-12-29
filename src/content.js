// All copy lives here, except the projects (see /admin). Edit this, not the components.
// [À REMPLIR] marks a placeholder for Hermes to fill in.

export const content = {
  identity: {
    // Nom public, ecrit pareil partout (accueil, pied de page, onglet, apercu).
    name: 'Hermès Kongo',
    family: 'KONGO',
    given: 'Hermès Eliram',
    role: 'Ingénieur logiciel',
    // Ou je suis : utile a un client local comme a une equipe a distance.
    location: 'Ouagadougou',
    timezone: 'GMT',
    intro:
      'Ingénieur logiciel. Je conçois et livre des produits complets, du premier écran à la production.',
    // Phrase du hero : une entree par ligne sur grand ecran.
    tagline: ['Je crée des logiciels,', 'du premier écran', 'à la mise en ligne'],
    // Sous la phrase du hero : ce que je construis, et pour qui.
    audience: 'Applications web et mobiles, API et serveurs. Pour les entreprises et les commerces, à Ouagadougou comme à distance.',
    // Pastille au-dessus du titre de l'accueil.
    announce: { tag: 'Disponible', text: 'Missions et collaborations', href: '#contact' },
    // Panneau sombre des chiffres : seulement des faits verifiables dans les projets ci-dessous.
    statsTitle: 'Le travail, en quelques chiffres',
    statsText: 'Des produits livrés, publiés et maintenus, que vous pouvez aller voir par vous-même.',
    stats: [
      { value: 8, label: 'projets réalisés, du web à l’embarqué' },
      { value: 3, label: 'applications publiées sur l’App Store et Google Play' },
      { value: 5, suffix: '/5', label: 'sur Upwork' },
      { value: 2, suffix: 'ᵉ', label: 'place au concours Smart-Elec 2026' },
    ],
    email: 'hermeskongo@gmail.com',
    // WhatsApp : `url` ouvre la conversation (format wa.me, sans + ni espaces).
    whatsapp: { label: '+226 07 42 59 08', url: 'https://wa.me/22607425908' },
    // CV en PDF, servi depuis public/cv/. Pour le mettre a jour : remplacer le fichier.
    cv: { label: 'Télécharger mon CV', url: '/cv/CV-Hermes-KONGO.pdf', filename: 'CV-Hermes-KONGO.pdf' },
    status: 'Disponible',
    socials: [
      { label: 'GitHub', url: 'https://github.com/hermeskongo' },
      { label: 'Upwork', url: 'https://www.upwork.com/freelancers/~01da2964c90bee8c17' },
    ],
  },

  // Meme ordre que les sections de la page (App.jsx).
  nav: [
    { id: 'work', label: 'Projets' },
    { id: 'services', label: 'Services' },
    { id: 'expertise', label: 'Outils' },
    { id: 'avis', label: 'Avis' },
    { id: 'about', label: 'Qui suis-je' },
    { id: 'parcours', label: 'Parcours' },
  ],

  about: {
    // « Qui suis-je » : le nom est ici, plus en grand dans l'accueil.
    lead: 'Moi, c’est Hermès Kongo',
    paragraphs: [
      "Ingénieur logiciel à Ouagadougou. Je conçois et livre des produits complets : web, mobile, API et infrastructure.",
      "Une plateforme de livraison, un serveur de messagerie, un outil pour développeurs, une station météo connectée : les sujets changent, l’exigence reste la même. Un code lisible, un produit rapide, des détails soignés.",
      "Je reprends aussi l’existant : terminer un projet en cours, corriger des bugs, stabiliser une application, puis la mettre en production.",
    ],
  },

  // Parcours : seulement des faits verifiables, du plus ancien au plus recent
  // (la page les affiche dans l'ordre inverse, la derniere etape ouverte).
  // `link` ajoute un lien a l'etape.
  parcours: {
    lead: 'Mon parcours dans la tech',
    text: 'Des premiers tutoriels, fin 2021, aux applications publiées sur les stores.',
    steps: [
      {
        period: 'Fin 2021',
        title: 'Les premiers pas, avec Grafikart',
        text: "Je commence le développement web en autodidacte avec les tutoriels de Grafikart : HTML, CSS, JavaScript et PHP, puis l’algorithmique et les bases de la programmation.",
        tags: ['HTML', 'CSS', 'JavaScript', 'PHP'],
        link: { label: 'grafikart.fr', url: 'https://grafikart.fr' },
      },
      {
        period: '2022 — 2024',
        title: 'Des projets pour progresser',
        text: 'Je consolide mes compétences en construisant des projets personnels, de la classe de première au lycée jusqu’à ma première année d’université, en parallèle de mes études.',
      },
      {
        period: '2024',
        title: 'IGA Casablanca',
        text: 'J’intègre IGA Casablanca, où je suis aujourd’hui en 3ᵉ année.',
      },
      {
        period: '2026',
        title: 'Smart-Elec : 2ᵉ place',
        text: 'Station météo connectée : capteurs Arduino, backend Python et tableau de bord web en direct. Un projet primé au concours.',
        tags: ['Arduino', 'Python', 'Flask-SocketIO'],
      },
      {
        period: '2026',
        title: 'Open source : Seedly',
        text: 'Un outil en ligne de commande publié sur npm : il génère des jeux de données PostgreSQL cohérents en lisant le schéma.',
        tags: ['TypeScript', 'npm', 'PostgreSQL'],
      },
      {
        period: '2026',
        title: 'Elgo, une plateforme de livraison',
        text: 'Une plateforme montée entre associés, dont je suis le seul développeur : environ 8 mois de développement, et j’en assure toujours l’évolution. Trois applications mobiles publiées sur l’App Store et Google Play, deux back-offices web et une API centrale testée (près de 1 800 tests d’intégration).',
        tags: ['Flutter', 'Node.js', 'PostgreSQL', 'Socket.IO'],
      },
      {
        period: 'Aujourd’hui',
        title: 'Freelance, ouvert à une collaboration',
        text: 'Freelance depuis 2024, à distance. C’est dans ce cadre que j’ai réalisé Apicore, La Kollection et le serveur mail de QuakBox. Je travaille sur des plateformes web, des boutiques en ligne, des sites vitrines et des logiciels internes, et je suis ouvert à rejoindre une équipe, à distance.',
        tags: ['Plateformes web', 'E-commerce', 'Logiciels internes', 'À distance'],
      },
    ],
  },

  // Trois rangees d'outils qui defilent. Tous servent dans au moins un projet
  // ci-dessous ou dans mon travail courant.
  expertise: {
    lead: 'Les outils avec lesquels je travaille',
    text: 'Interface, mobile, serveur, base de données et mise en production\u00a0: je couvre toute la chaîne.',
    rows: [
      ['React', 'Next.js', 'TypeScript', 'Tailwind CSS', 'Framer Motion', 'Flutter', 'React Native', 'Vite'],
      ['Node.js', 'Express', 'PostgreSQL', 'REST API', 'Socket.IO', 'Redis', 'Prisma', 'Python'],
      ['Git', 'Docker', 'Figma', 'Nginx', 'Cloudflare', 'Postfix', 'SQLite', 'Arduino'],
    ],
    // Logo devant chaque outil (fichiers de public/logos/<slug>.svg et
    // <slug>-color.svg). Un outil absent de cette table porte ses initiales.
    icons: {
      'React': 'react',
      'Next.js': 'nextdotjs',
      'TypeScript': 'typescript',
      'Tailwind CSS': 'tailwindcss',
      'Framer Motion': 'framer',
      'Flutter': 'flutter',
      'React Native': 'react', // meme symbole que React
      'Node.js': 'nodedotjs',
      'Express': 'express',
      'PostgreSQL': 'postgresql',
      'Socket.IO': 'socketdotio',
      'Redis': 'redis',
      'Prisma': 'prisma',
      'Python': 'python',
      'Nginx': 'nginx',
      'Cloudflare': 'cloudflare',
      'SQLite': 'sqlite',
      'Arduino': 'arduino',
      'Git': 'git',
      'Docker': 'docker',
      'Figma': 'figma',
      'Vite': 'vite',
    },
  },

  // Les projets eux-memes vivent dans la base : ils s'ecrivent dans /admin.
  work: {
    lead: 'Des projets réels, de l’application au serveur',
    text: 'Applications mobiles, plateformes web, infrastructure, outil open source, objet connecté : voici ce que j’ai construit récemment.',
    more: 'Et aussi',
  },

  // Services : volontairement simple, sans prix ni options. Chaque ligne ouvre
  // un e-mail deja titre avec le service choisi.
  // Deux onglets : chacun porte ses quatre services. `icon` designe le dessin
  // dans Services.jsx (vitrine, saas, ecom, mobile, api, reprise).
  services: {
    lead: 'Ce que je construis pour vous',
    // Le deroule d'un projet, sous les cartes. Pas de prix affiche : sur devis.
    process: {
      title: 'Comment on travaille',
      note: 'Tarif sur devis : le prix et le délai sont fixés avant de commencer.',
      steps: [
        { title: 'On échange', text: 'Par message ou en appel : votre besoin, vos délais et votre budget.' },
        { title: 'Un devis clair', text: 'Ce qui sera livré, le prix et le délai, par écrit.' },
        { title: 'Le développement', text: 'Après validation et acompte, je construis et je vous montre l’avancement régulièrement.' },
        { title: 'La mise en ligne', text: 'Livraison, prise en main, et je reste joignable pour la suite.' },
      ],
    },
    // Le premier onglet est celui ouvert par defaut : les entreprises.
    audiences: [
      {
        id: 'entreprises',
        label: 'Entreprises',
        intro: 'Un produit à lancer, un outil interne à créer ou un développeur de plus dans votre équipe : je prends en charge l’interface, le serveur et la mise en production.',
        items: [
          {
            icon: 'saas',
            title: 'SaaS et outils métier',
            desc: 'Comptes, rôles, tableau de bord et abonnements : le produit que vous vendez, ou le logiciel dont vos équipes se servent chaque jour.',
          },
          {
            icon: 'api',
            title: 'API et intégrations',
            desc: 'Une API documentée et testée, reliée à vos outils : paiement, Mobile Money, notifications et temps réel.',
          },
          {
            icon: 'ecom',
            title: 'Plateforme web',
            desc: 'Vos clients commandent, suivent et échangent en ligne ; vous pilotez l’activité depuis un back-office.',
          },
          {
            icon: 'mobile',
            title: 'Application mobile',
            desc: 'iOS et Android, de la maquette à la publication, reliées à votre back-end.',
          },
        ],
        // Bandeau sous les cartes : l'offre d'integrer l'equipe, a distance.
        join: {
          title: 'Intégrer votre équipe, à distance',
          desc: 'Je suis aussi ouvert à une collaboration plus durable : rejoindre votre entreprise comme développeur, à distance, et travailler avec vos équipes.',
          cta: 'Proposer une collaboration',
          type: 'Collaboration à distance', // choix du formulaire du contact
        },
      },
      {
        id: 'commerces',
        label: 'Indépendants et commerces',
        short: 'Commerces', // libelle de l'onglet sur telephone
        intro: 'Commerçant, artisan, indépendant, créateur : un outil à votre mesure, simple à faire vivre au quotidien.',
        items: [
          {
            icon: 'vitrine',
            title: 'Site vitrine',
            desc: 'Un site rapide et soigné qui présente votre activité et transforme les visiteurs en contacts.',
          },
          {
            icon: 'ecom',
            title: 'Boutique en ligne',
            desc: 'Catalogue, panier et paiement en ligne pour vendre sans intermédiaire, avec un espace pour tout gérer.',
          },
          {
            icon: 'mobile',
            title: 'Application mobile',
            desc: 'iOS et Android, de la maquette à la publication sur les stores.',
          },
          {
            icon: 'reprise',
            title: 'Reprise de projet',
            desc: 'Un site ou une application à terminer, un bug à corriger : je reprends, je stabilise et je mets en ligne.',
          },
        ],
      },
    ],
  },

  /*
    Avis clients verifies. La section grandit toute seule : ajouter un objet
    dans `items` suffit. `pull` est la phrase mise en titre de la carte : une
    phrase de l'avis lui-meme, choisie a la main (jamais reecrite).
    Un temoignage se cite dans sa langue d'origine : `lang` sert au navigateur
    (cesure, synthese vocale), on ne traduit pas.
  */
  testimonials: {
    lead: 'Ce que disent mes clients',
    text: 'Leurs mots, dans leur langue d’origine.',
    items: [
      {
        quote:
          'Hermes is truly one of the top all-around professionals in the industry. His extensive full-stack experience shows in every interaction, and his commitment to honesty sets him apart. He consistently goes above and beyond to ensure his clients are fully satisfied in every circumstance. Five stars are simply not enough to describe how professional, reliable, and genuinely honest he is. Thank you, Hermes, for everything you do, your dedication speaks for itself.',
        pull: 'Five stars are simply not enough.',
        lang: 'en',
        author: 'Gatien Georges (QuakBox)',
        meta: 'Client · Upwork · Août 2026',
        rating: 5,
        source: { label: 'Profil Upwork', url: 'https://www.upwork.com/freelancers/~01da2964c90bee8c17' },
      },
      {
        quote:
          "Hermes est très à l'écoute de mes demandes : chaque fonctionnalité a été implémentée avec un bon suivi. La plateforme est bien meilleure que ce que j'imaginais au départ. Il a dépassé mes attentes en fonctionnalités, en délais et en finition, même visuellement. Vraiment, c'est du propre.",
        pull: 'Il a dépassé mes attentes.',
        lang: 'fr',
        author: 'Alice Traoré (Apicore)',
        meta: 'Cliente',
      },
    ],
  },

  // `types` : les pastilles « Type de projet » du formulaire.
  contact: {
    lead: 'Un projet en tête ?',
    body: 'Application, plateforme, site ou serveur : décrivez votre besoin en quelques lignes.',
    response: 'Réponse sous 24 h',
    types: [
      'Application mobile',
      'Plateforme web',
      'Site vitrine',
      'Boutique en ligne',
      'SaaS et outils métier',
      'API et intégrations',
      'Serveur et mise en production',
      'Reprise de projet',
      'Collaboration à distance',
      'Autre',
    ],
    // « Pour quand ? » : facultatif, ajoute une ligne « Délai » au message.
    when: ['Urgent', 'Sous 1 mois', '2 à 3 mois', 'Flexible'],
  },
}
