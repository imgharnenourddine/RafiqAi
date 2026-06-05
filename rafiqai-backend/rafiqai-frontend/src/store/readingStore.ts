import { create } from "zustand";

import { mockBooks } from "../data/mockBooks";
import { Book } from "../types/book";

interface ReadingState {
  books: Book[];
  activeBookId: string;
  scannedText?: string;
  setActiveBook: (bookId: string) => void;
  updateProgress: (bookId: string, progress: number) => void;
  addScannedBook: (text: string) => Book;
}

export const useReadingStore = create<ReadingState>((set, get) => ({
  books: mockBooks,
  activeBookId: "book_alchimiste",
  scannedText: undefined,
  setActiveBook: (bookId) => set({ activeBookId: bookId }),
  updateProgress: (bookId, progress) =>
    set((state) => ({
      books: state.books.map((book) => (book.id === bookId ? { ...book, progress } : book))
    })),
  addScannedBook: (text) => {
    const book: Book = {
      id: `scan_${Date.now()}`,
      title: "Livre scanne",
      author: "Page detectee",
      coverUrl: "https://picsum.photos/seed/rafiq-scan/300/440",
      progress: 1,
      currentChapter: "Texte extrait",
      language: "fr",
      category: "Scans",
      status: "reading",
      description: text
    };

    set({
      books: [book, ...get().books],
      activeBookId: book.id,
      scannedText: text
    });

    return book;
  }
}));
