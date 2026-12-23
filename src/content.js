// All copy / data lives here. Edit this, not the components.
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
    // Phrase du hero. Les mots entre *asterisques* passent en italique bleu.
    tagline: 'Je crée des *sites web*, des boutiques en ligne et des *applications*.',
    // Sous la phrase du hero : a qui je m'adresse en premier.
    audience: 'De la maquette à la mise en ligne, pour les entreprises et les commerces, à Ouagadougou comme à distance. Je m’occupe de tout, de l’interface au serveur.',
    // Ligne de preuve sous les boutons du hero : le projet phare.
    highlight: {
      name: 'Elgo',
      text: 'associé et seul développeur · 3 apps publiées sur les stores',
      href: '#work',
    },
    // Repères de la section À propos : seulement des faits verifiables dans les projets ci-dessous.
    stats: [
      { value: 8, label: 'projets réalisés' },
      { value: 3, label: 'apps publiées sur les stores' },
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

  // Meme ordre que les sections de la page (App.jsx) : le numero de chaque
  // section en decoule.
  nav: [
    { id: 'work', label: 'Projets' },
    { id: 'avis', label: 'Avis' },
    { id: 'services', label: 'Services' },
    { id: 'expertise', label: 'Expertise' },
    { id: 'about', label: 'Qui suis-je' },
    { id: 'parcours', label: 'Parcours' },
    { id: 'contact', label: 'Contact' },
  ],

  about: {
    // « Qui suis-je » : le nom est ici, plus en grand dans l'accueil.
    lead: 'Moi, c’est *Hermès Kongo*.',
    paragraphs: [
      "Ingénieur logiciel à Ouagadougou. Depuis plusieurs années, je construis des applications complètes : interfaces soignées, back-ends solides, et tout ce qu'il y a entre les deux — web, mobile, API et infrastructure.",
      "Je reprends aussi l'existant : terminer un projet en cours, corriger des bugs, stabiliser, améliorer un segment puis mettre en production. J'aime le travail bien fait — un code lisible, des produits rapides, des détails qui tiennent la route.",
    ],
  },

  // Parcours : seulement des faits verifiables, du plus ancien au plus recent
  // (la frise se remplit en descendant). La derniere etape est « en cours ».
  // `link` ajoute un lien a l'etape.
  parcours: {
    lead: 'Mon parcours dans la *tech*, côté développement web.',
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
        text: 'Freelance depuis 2024, à distance. C’est dans ce cadre que j’ai réalisé Apicore, La Kollection et le serveur mail de QuakBox. Aujourd’hui, je travaille principalement sur des plateformes e-commerce, avec quelques sites vitrines et logiciels internes. Je suis ouvert à rejoindre une équipe, à distance.',
        tags: ['E-commerce', 'Sites vitrines', 'Logiciels internes', 'Remote'],
      },
    ],
  },

  // Quatre domaines. Les projets affiches en face de chaque domaine se deduisent
  // des `tags` des projets (work.projects) : pas besoin de les ecrire ici.
  expertise: {
    lead: 'Ce que je maîtrise, et les projets qui le *prouvent*.',
    groups: [
      // `exclude` : projets a ne pas montrer comme preuve de ce domaine. Seedly utilise
      // TypeScript mais c'est un outil en ligne de commande, pas du front-end.
      { key: 'frontend', label: 'Front-end', items: ['React', 'Next.js', 'TypeScript', 'Tailwind CSS', 'Framer Motion'], exclude: ['Seedly'] },
      { key: 'mobile', label: 'Mobile', items: ['Flutter', 'React Native'] },
      { key: 'backend', label: 'Back-end', items: ['Node.js', 'Express', 'PostgreSQL', 'REST API'] },
      { key: 'tools', label: 'Outils', items: ['Git', 'Docker', 'Figma', 'Vite'] },
    ],
    // Logo devant chaque outil des lignes (fichiers de public/logos/<slug>.svg et
    // <slug>-color.svg). Un outil absent de cette table s'affiche sans logo.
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
      'Git': 'git',
      'Docker': 'docker',
      'Figma': 'figma',
      'Vite': 'vite',
    },
  },

  // La bande qui defile entre les projets et les avis : les outils de mes
  // projets. `logo` : fichier de public/logos/ (la version -color.svg, sauf
  // `ink: true` pour les logos dont la couleur est presque blanche) ; `img` :
  // une image toute faite.
  stack: [
    { name: 'React', logo: 'react' },
    { name: 'Next.js', logo: 'nextdotjs', ink: true },
    { name: 'TypeScript', logo: 'typescript' },
    { name: 'Tailwind CSS', logo: 'tailwindcss' },
    { name: 'Flutter', logo: 'flutter' },
    { name: 'Dart', logo: 'dart' },
    { name: 'Node.js', logo: 'nodedotjs' },
    { name: 'Express', logo: 'express', ink: true },
    { name: 'PostgreSQL', logo: 'postgresql' },
    { name: 'Prisma', logo: 'prisma' },
    { name: 'Redis', logo: 'redis' },
    { name: 'Socket.IO', logo: 'socketdotio' },
    { name: 'Docker', logo: 'docker' },
    { name: 'Nginx', logo: 'nginx' },
    { name: 'Cloudflare', logo: 'cloudflare' },
    { name: 'Git', logo: 'git' },
    { name: 'Figma', logo: 'figma' },
    { name: 'Vite', logo: 'vite' },
    { name: 'Framer Motion', logo: 'framer' },
    { name: 'Python', logo: 'python' },
    { name: 'Arduino', logo: 'arduino' },
    { name: 'SQLite', logo: 'sqlite' },
    { name: 'Claude Code', img: '/logos/claudecode.webp' },
    { name: 'Codex', img: '/logos/codex.webp' },
  ],

  // `pitch` : une phrase en langage client, sur la carte et en tete de la
  // fiche. `blurb` : le detail technique, dans la fiche ouverte.
  work: {
    lead: 'Une sélection de *projets*.',
    projects: [
      {
        name: 'Elgo',
        similar: 'Application mobile', // « Le même pour moi » : type preselectionne dans le contact
        featured: true, // carte vedette, plus large, en tete des projets
        year: '2026',
        category: 'Mobile · Plateforme',
        badge: 'En production',
        pitch: "Une plateforme de livraison complète : trois applications publiées sur l'App Store et Google Play, pour les clients, les livreurs et les partenaires, avec un suivi en temps réel.",
        blurb:
          "Plateforme de livraison multi-acteurs, conçue et développée de bout en bout : trois applications mobiles publiées sur l'App Store et Google Play — client, livreur, partenaire — deux back-offices web et une API centrale qui orchestre commandes, courses et paiements. Suivi des livraisons en temps réel, notifications push, files de tâches et commissions calculées à la course.",
        tags: ['Flutter', 'Node.js', 'PostgreSQL', 'Socket.IO', 'Redis', 'Docker', 'Git'],
        // « Ma participation » : role + duree s'affichent sur la ligne du
        // projet ; la fiche ouverte ajoute le statut et le texte.
        participation: {
          role: 'Associé, seul développeur',
          duration: 'Environ 8 mois',
          status: 'Toujours en développement',
          text: "Elgo est un projet entre associés, et j'en suis le seul développeur. Conception technique, développement, publication et exploitation : trois applications mobiles, deux back-offices web, l'API et l'infrastructure. J'ai écrit l'ensemble du code en environ 8 mois, et j'en assure toujours le développement au quotidien.",
        },
        links: [
          { label: 'App Store', url: 'https://apps.apple.com/us/developer/elgo/id6790060298' },
          { label: 'Google Play', url: 'https://play.google.com/store/apps/developer?id=Elgo' },
        ],
        url: 'https://apps.apple.com/us/developer/elgo/id6790060298',
        image: '/projects/elgo-cover.webp',
      },
      {
        name: 'La Kollection',
        similar: 'Boutique en ligne', // « Le même pour moi » : type preselectionne dans le contact
        year: '2026',
        category: 'E-commerce · Fullstack',
        badge: 'En ligne',
        pitch: "La boutique en ligne d'une marque de prêt-à-porter féminin à Abidjan : les clientes commandent et suivent leur commande, la gérante pilote tout depuis son tableau de bord.",
        blurb:
          "Boutique en ligne de prêt-à-porter féminin à Abidjan, avec son espace de gestion : catalogue de 27 pièces par famille, panier, commande finalisée sur WhatsApp, suivi de commande par lien et avis déposés après livraison. Côté gérante : tableau de bord, articles et photos, commandes avec export Excel, promotions et newsletter. Site, API Express et PostgreSQL, administration en React, hébergés sur Cloudflare et Railway.",
        tags: ['React', 'TypeScript', 'Express', 'PostgreSQL', 'Drizzle', 'Cloudflare', 'Git'],
        participation: {
          role: 'Développé seul',
          text: 'Site, serveur, base de données, administration et mise en ligne : tout est de moi.',
        },
        links: [{ label: 'Voir le site', url: 'https://la-kollection.com' }],
        url: 'https://la-kollection.com',
        image: '/projects/la-kollection-cover.webp',
      },
      {
        name: 'Apicore',
        similar: 'Boutique en ligne', // « Le même pour moi » : type preselectionne dans le contact
        year: '2026',
        category: 'E-commerce · Fullstack',
        badge: 'En production',
        pitch: "Une boutique en ligne de matériel apicole pour l'Afrique de l'Ouest, avec un back-office qui suit les commandes en temps réel et le chiffre d'affaires.",
        blurb:
          "Boutique e-commerce complète de matériel apicole pour l'Afrique de l'Ouest : catalogue filtré par catégorie, panier, checkout et suivi de commande. Le tout doublé d'un back-office admin complet — gestion des produits, commandes en temps réel et analytics (chiffre d'affaires, panier moyen, top produits). Next.js, PostgreSQL/Prisma et authentification NextAuth.",
        tags: ['Next.js', 'TypeScript', 'PostgreSQL', 'Prisma', 'NextAuth', 'Git'],
        participation: { role: 'Développé seul', text: 'Boutique, back-office, base de données et authentification : tout est de moi.' },
        links: [{ label: 'Voir le site', url: 'https://apicore-eta.vercel.app/' }],
        url: 'https://apicore-eta.vercel.app/',
        image: '/projects/apicore-cover.webp',
      },
      {
        name: 'QuakBox',
        similar: 'Serveur et mise en production', // « Le même pour moi » : type preselectionne dans le contact
        year: '2026',
        category: 'Infrastructure · Mission',
        badge: 'Travail en équipe',
        badgeColor: '#54A4DD',
        pitch: "Une messagerie professionnelle sur le propre serveur du client : envoi et réception vérifiés avec Gmail et Outlook, sans interrompre les six sites déjà en ligne.",
        blurb:
          "Serveur mail auto-hébergé pour QuakBox, mis en place sur le serveur du client, au sein de l'équipe de Gatien Georges. Mailcow (Postfix, Dovecot, Rspamd, webmail) branché derrière le nginx existant sans interrompre les six sites déjà en production ; TLS sur tous les ports, authentification complète du domaine (SPF, DKIM, DMARC, DNS inverse), 52 alias, et envoi et réception vérifiés avec Gmail et Outlook.",
        tags: ['Mailcow', 'Postfix', 'Dovecot', 'Nginx', 'Docker', 'DNS'],
        // `internal` : lien interne (ancre) ; il ferme la fiche ouverte puis fait defiler.
        links: [
          { label: 'Upwork', url: 'https://www.upwork.com/freelancers/~01da2964c90bee8c17' },
          { label: 'Voir l’avis', url: '#avis', internal: true },
        ],
        participation: {
          role: 'Serveur mail, au sein d’une équipe',
          status: 'Livré et documenté · août 2026',
          text: "Je suis intervenu aux côtés des autres développeurs de Gatien Georges, sur la partie messagerie : choix de l'architecture, installation, réglage de la délivrabilité, puis un guide de passation de neuf pages pour que l'équipe puisse exploiter, modifier ou reconstruire le serveur sans dépendre de moi.",
        },
      },
      {
        name: 'Habitudes',
        similar: 'Application mobile', // « Le même pour moi » : type preselectionne dans le contact
        year: '2026',
        category: 'Mobile',
        pitch: "Une application mobile pour suivre ses habitudes, qui fonctionne entièrement sans connexion : séries, historique sur six mois et statistiques.",
        blurb:
          "Suivi d'habitudes 100 % hors-ligne : séries, heatmap sur six mois et statistiques par habitude.",
        tags: ['Flutter', 'Dart', 'Riverpod', 'SQLite', 'Git'],
        participation: { role: 'Développé seul', text: 'Conception, développement et stockage hors-ligne : tout est de moi.' },
        url: 'https://github.com/hermeskongo/flutter-habit-tracker',
        image: '/projects/flutter-habit-tracker.webp',
      },
      {
        name: 'Fluently',
        similar: 'Plateforme web', // « Le même pour moi » : type preselectionne dans le contact
        year: '2026',
        category: 'Web · Fullstack',
        pitch: "Une plateforme pour pratiquer une langue avec d'autres personnes : mise en relation par langues, messagerie instantanée et appels vidéo.",
        blurb:
          "Plateforme d'échange linguistique : matching par langues, messagerie temps réel et appels vidéo.",
        tags: ['React', 'Express', 'PostgreSQL', 'Stream SDK', 'Git'],
        participation: { role: 'Développé seul', text: 'Front, API, base de données, messagerie et appels vidéo : tout est de moi.' },
        url: 'https://github.com/hermeskongo/fluently',
        image: '/projects/fluently-cover.webp',
      },
      {
        name: 'Seedly',
        year: '2026',
        category: 'Outil · CLI',
        badge: 'Open source · npm',
        pitch: "Un outil open source pour développeurs, publié sur npm : il remplit une base PostgreSQL de données réalistes en lisant sa structure.",
        blurb:
          'Projet open source, publié sur npm : génère des jeux de données PostgreSQL cohérents en lisant le schéma — clés étrangères, contraintes et données réalistes, sans fichiers de seed à maintenir.',
        tags: ['TypeScript', 'PostgreSQL', 'Node.js', 'CLI', 'Git'],
        participation: { role: 'Développé seul', text: 'Conception, développement, documentation et publication sur npm : tout est de moi.' },
        install: 'npm i @elirames/seedly',
        links: [
          { label: 'npm', url: 'https://www.npmjs.com/package/@elirames/seedly' },
          { label: 'Documentation', url: 'https://hermeskongo.github.io/seedly' },
          { label: 'GitHub', url: 'https://github.com/hermeskongo/seedly' },
        ],
        url: 'https://github.com/hermeskongo/seedly',
        image: '/projects/seedly-cover.webp',
      },
      {
        name: 'Station météo IoT',
        year: '2026',
        category: 'IoT · Embarqué',
        badge: '2ᵉ place · Smart-Elec 2026',
        badgeColor: '#54A4DD',
        pitch: "Une station météo connectée, primée au concours Smart-Elec 2026 : mesures en direct sur un tableau de bord web et ventilateur piloté automatiquement.",
        blurb:
          "Station météo connectée, primée au concours Smart-Elec 2026 : température, humidité, pression et luminosité en temps réel, avec pilotage automatique et manuel d'un ventilateur. Arduino et capteurs, backend Python, dashboard web live.",
        tags: ['Arduino', 'Python', 'Flask-SocketIO', 'IoT', 'Git'],
        participation: { role: 'Développé seul', text: 'Capteurs Arduino, backend Python et dashboard web : tout est de moi.' },
        url: 'https://github.com/hermeskongo/IoT_weather_project',
        image: '/projects/iot-cover.webp',
      },
    ],
  },

  // Services : volontairement simple, sans prix ni options. Chaque ligne ouvre
  // un e-mail deja titre avec le service choisi.
  // Deux onglets : chacun porte ses quatre services. `icon` designe le dessin
  // dans Services.jsx (vitrine, saas, ecom, mobile, api, reprise).
  services: {
    lead: 'Ce que je *conçois* pour vous.',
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
        intro: 'Un produit, un outil interne ou un développeur de plus dans votre équipe : un back-end solide, testé, et une vraie collaboration à distance.',
        items: [
          {
            icon: 'saas',
            title: 'SaaS et outils métier',
            desc: 'Comptes, rôles, tableau de bord et abonnements : le produit que vous vendez ou l’outil de vos équipes.',
          },
          {
            icon: 'api',
            title: 'API et intégrations',
            desc: 'Une API REST documentée et testée, avec paiement Mobile Money, notifications et temps réel.',
          },
          {
            icon: 'ecom',
            title: 'Application e-commerce',
            desc: 'Catalogue, commandes et paiement en ligne, avec un back-office pour piloter l’activité.',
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
        intro: 'Commerçant, artisan, indépendant, créateur : un outil à votre mesure, que vous pouvez faire vivre seul.',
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
    kicker: 'Témoignages',
    lead: 'Ce que disent mes *clients*.',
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

  // Le formulaire n'envoie rien lui-meme : il ouvre WhatsApp ou l'e-mail avec
  // le message deja ecrit. `types` : les pastilles « Type de projet ».
  contact: {
    lead: 'Un projet en *tête* ?',
    body: 'Dites-moi en quelques lignes ce que vous voulez construire.',
    response: 'Réponse sous 24 h',
    types: [
      'Site vitrine',
      'Boutique en ligne',
      'Application mobile',
      'Plateforme web',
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
