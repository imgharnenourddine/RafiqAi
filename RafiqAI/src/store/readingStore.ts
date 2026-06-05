import { create } from "zustand";

import { bookService } from "../services/bookService";
import { readingSessionService } from "../services/readingSessionService";
import { Book } from "../types/book";

interface ReadingSession {
  sessionId: number | null;
  bookId: string;
  bookTitle: string;
  author?: string;
  coverUrl?: string;
  source?: string;
  chapterNum: number;
  positionSeconds: number;
  totalDuration: number;
  language: string;
  chapterText: string;
  isPlaying: boolean;
  speed: number;
}

interface ReadingState {
  books: Book[];
  activeBookId: string;
  scannedText?: string;
  session: ReadingSession | null;
  resumeList: unknown[];
  isLoading: boolean;

  setActiveBook: (bookId: string) => void;
  setBooks: (books: Book[]) => void;
  updateProgress: ((bookId: string, progress: number) => void) &
    ((positionSeconds: number) => Promise<void>);
  addScannedBook: (text: string) => Book;

  startReading: (
    userId: number,
    bookId: string,
    bookTitle: string,
    language: string,
    chapter?: number,
    source?: string,
    metadata?: { author?: string; coverUrl?: string }
  ) => Promise<void>;
  loadResumeList: (userId: number) => Promise<void>;
  setPlaying: (value: boolean) => void;
  setSpeed: (speed: number) => void;
  setChapterText: (text: string) => void;
  stopSession: () => void;
}

export const useReadingStore = create<ReadingState>((set, get) => ({
  books: [],
  activeBookId: "",
  scannedText: undefined,
  session: null,
  resumeList: [],
  isLoading: false,

  setActiveBook: (bookId) => set({ activeBookId: bookId }),
  setBooks: (books) => set({ books }),

  updateProgress: (async (bookIdOrPosition: string | number, progress?: number) => {
    if (typeof bookIdOrPosition === "string") {
      set((state) => ({
        books: state.books.map((book) =>
          book.id === bookIdOrPosition ? { ...book, progress: progress ?? book.progress } : book
        )
      }));
      return;
    }

    const { session } = get();
    if (!session?.sessionId) return;

    set((state) => ({
      session: state.session ? { ...state.session, positionSeconds: bookIdOrPosition } : null
    }));

    await readingSessionService.updateProgress(session.sessionId, bookIdOrPosition, session.chapterNum);
  }) as ReadingState["updateProgress"],

  addScannedBook: (text) => {
    const book: Book = {
      id: `scan_${Date.now()}`,
      title: "Livre scanne",
      author: "Page detectee",
      coverUrl: "https://picsum.photos/seed/rafiq-scan/300/440",
      progress: 1,
      currentChapter: "Texte extrait",
      language: "french",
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
  },

  startReading: async (userId, bookId, bookTitle, language, chapter = 1, source = "open_library", metadata = {}) => {
    set({ isLoading: true });
    try {
      const { session_id } = await readingSessionService.startSession(userId, bookId, bookTitle, language);
      const chapterData = await bookService.getChapter(bookId, chapter, source);
      const chapterText = chapterData.content || chapterData.text || "";
      const estimatedDuration = Math.max(60, Math.round(chapterText.length / 12));

      set({
        session: {
          sessionId: session_id,
          bookId,
          bookTitle,
          author: metadata.author,
          coverUrl: metadata.coverUrl,
          source,
          chapterNum: chapter,
          positionSeconds: 0,
          totalDuration: estimatedDuration,
          language,
          chapterText,
          isPlaying: false,
          speed: 1
        },
        activeBookId: bookId,
        isLoading: false
      });
    } catch (error) {
      set({ isLoading: false });
      throw error;
    }
  },

  loadResumeList: async (userId) => {
    const data = await readingSessionService.getResumeList(userId);
    set({ resumeList: data });
  },

  setPlaying: (value) =>
    set((state) => ({
      session: state.session ? { ...state.session, isPlaying: value } : null
    })),

  setSpeed: (speed) =>
    set((state) => ({
      session: state.session ? { ...state.session, speed } : null
    })),

  setChapterText: (text) =>
    set((state) => ({
      session: state.session
        ? {
            ...state.session,
            chapterText: text,
            totalDuration: Math.max(60, Math.round(text.length / 12))
          }
        : null
    })),

  stopSession: () => set({ session: null })
}));
