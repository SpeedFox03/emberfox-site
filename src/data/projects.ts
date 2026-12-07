export interface Project {
  id: string;
  category: string;
  label: string;
  title: string;
  titleAccent: string;
  seoTitle: string;
  desc: string;
  stack?: string[];
  year?: string;
  url: string;
  brief: string;
  approach: string;
  delivered: string[];
  photos: string[];
  photoDescriptions: string[];
}

const momentDArt: Project = {
  id: 'moment-d-art',
  category: 'Sites Web',
  label: 'Site vitrine · artisan peintre',
  title: 'Moment D. Art',
  titleAccent: 'D. Art',
  seoTitle: 'Moment D. Art : réalisation d’un site vitrine',
  desc: 'Un site vitrine pour Arno Momin, artisan peintre : présentation des prestations, galerie de réalisations et formulaire de devis.',
  stack: ['Astro', 'CSS', 'Netlify'],
  year: '2025',
  url: 'https://www.momentdart.be',
  brief: 'Présenter le travail de Moment D. Art aux particuliers et aux entreprises qui cherchent un artisan pour un chantier de peinture, de finition ou de décoration. Le site indique les zones d’intervention, dont Ciney, Namur et le Condroz.',
  approach: 'Chaque prestation a sa propre page pour expliquer les travaux et les finitions possibles. Les photos de chantiers illustrent le résultat. Le formulaire de devis permet ensuite de préciser la demande et le lieu des travaux.',
  delivered: ['Présentation de l’activité et des prestations', 'Pages consacrées à la peinture, aux enduits décoratifs et aux revêtements', 'Galerie de réalisations', 'Formulaire de demande de devis', 'Présentation adaptée au mobile et à l’ordinateur'],
  photos: Array.from({ length: 8 }, (_, i) => `/images/projects/moment-d-art/${String(i + 1).padStart(2, '0')}.png`),
  photoDescriptions: Array.from({ length: 8 }, () => 'Capture du site Moment D. Art, artisan peintre : présentation des prestations et des réalisations'),
};

export const immoChat: Project = {
  id: 'immochat',
  category: 'Applications',
  label: 'Application web · immobilier',
  title: 'ImmoChat',
  titleAccent: 'ImmoChat',
  seoTitle: 'ImmoChat, application web de recherche immobilière',
  desc: 'ImmoChat est une application web de recherche immobilière en Belgique. Décrivez le bien à acheter ou à louer avec vos propres mots.',
  url: 'https://immochat.eu/',
  brief: 'Une recherche de logement commence souvent par des envies difficiles à traduire en filtres, comme une rue calme ou un séjour lumineux. ImmoChat permet de les exprimer dès le départ.',
  approach: 'Le visiteur choisit son point de départ, par exemple acheter ou louer, puis décrit ce qu’il cherche dans une conversation. Il peut préciser ses envies au fil de l’échange. Un score de correspondance l’aide à comparer les biens proposés selon les critères exprimés.',
  delivered: [
    'Recherche de biens à acheter ou à louer en langage naturel',
    'Suggestions de biens avec un score de correspondance',
    'Première estimation indicative pour un projet de vente',
  ],
  photos: ['/images/projects/immochat/accueil.png'],
  photoDescriptions: ['Accueil d’ImmoChat avec le champ de conversation pour décrire un projet immobilier'],
};

export const projects = [momentDArt, immoChat];
