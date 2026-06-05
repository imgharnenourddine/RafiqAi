import { Book } from "../types/book";

export const mockBooks: Book[] = [
  {
    id: "book_alchimiste",
    title: "L'alchimiste",
    author: "Paulo Coelho",
    coverUrl: "https://picsum.photos/seed/rafiq-alchimiste/300/440",
    progress: 15,
    currentChapter: "Chapitre 3",
    language: "french",
    category: "Developpement personnel",
    status: "reading",
    description: "Un recit simple sur les signes, le courage et le voyage interieur."
  },
  {
    id: "book_miserables",
    title: "Les Miserables",
    author: "Victor Hugo",
    coverUrl: "https://picsum.photos/seed/rafiq-miserables/300/440",
    progress: 0,
    language: "french",
    category: "Histoire",
    status: "bookmarked",
    description: "Un grand roman social sur la justice, la dignite et la redemption."
  },
  {
    id: "book_legacy_men",
    title: "رجال في الشمس",
    author: "Ghassan Kanafani",
    coverUrl: "https://picsum.photos/seed/rafiq-rijal/300/440",
    progress: 30,
    currentChapter: "الفصل الثاني",
    language: "french",
    category: "Histoire",
    status: "reading",
    description: "Une histoire courte, intense et profonde."
  },
  {
    id: "book_four_agreements",
    title: "Les quatre accords",
    author: "Don Miguel Ruiz",
    coverUrl: "https://picsum.photos/seed/rafiq-accords/300/440",
    progress: 48,
    currentChapter: "Accord 2",
    language: "french",
    category: "Developpement personnel",
    status: "reading",
    description: "Des principes clairs pour mieux parler, agir et choisir."
  },
  {
    id: "book_prince",
    title: "Le Petit Prince",
    author: "Antoine de Saint-Exupery",
    coverUrl: "https://picsum.photos/seed/rafiq-prince/300/440",
    progress: 10,
    currentChapter: "Planete 1",
    language: "french",
    category: "Enfants",
    status: "reading",
    description: "Une lecture douce pour comprendre l'amitie et l'imaginaire."
  },
  {
    id: "book_morocco",
    title: "تاريخ المغرب",
    author: "Abdellah Laroui",
    coverUrl: "https://picsum.photos/seed/rafiq-morocco/300/440",
    progress: 0,
    language: "french",
    category: "Histoire",
    status: "bookmarked",
    description: "Une introduction accessible aux grandes periodes de l'histoire marocaine."
  }
];
