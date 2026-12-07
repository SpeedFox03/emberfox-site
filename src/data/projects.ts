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
  brief: 'Présenter le travail d’un artisan peintre et permettre aux visiteurs de découvrir ses prestations avant de prendre contact pour leur chantier.',
  approach: 'Une structure organisée autour des services de peinture et de décoration, avec une place importante donnée aux réalisations et un accès au formulaire de devis.',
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
  approach: 'La recherche commence dans une conversation. Les annonces proposées s’accompagnent d’un score de correspondance qui aide à les comparer selon les critères exprimés.',
  delivered: [
    'Recherche de biens à acheter ou à louer en langage naturel',
    'Suggestions de biens avec un score de correspondance',
    'Première estimation indicative pour un projet de vente',
  ],
  photos: ['/images/projects/immochat/accueil.png'],
  photoDescriptions: ['Accueil d’ImmoChat avec le champ de conversation pour décrire un projet immobilier'],
};

export const projects = [momentDArt, immoChat];
