import apiClient from "./api";
import { ScanResult } from "../types/book";
import { Language } from "../types/user";
import { normalizeFrontendLanguage } from "../utils/language";

const FALLBACK_COVER = "https://picsum.photos/seed/rafiq-book/300/440";

export function normalizeBookFromBackend(book: any) {
  const coverUrl = book.coverUrl || book.cover_url || "";
  return {
    id: String(book.id),
    title: book.title || "Livre sans titre",
    author: book.author || "",
    coverUrl: coverUrl || FALLBACK_COVER,
    cover_url: book.cover_url,
    progress: book.progress || 0,
    currentChapter: book.currentChapter,
    language: normalizeFrontendLanguage(book.language),
    category: book.category || "general",
    status: book.status || "bookmarked",
    description: book.description || book.preview_text || "",
    source: book.source || "open_library",
    available: book.available,
    pages: book.pages,
    year: book.year
  };
}

export const bookService = {
  searchBooks: async (query: string, language: string, limit = 10, category = "general") => {
    const response = await apiClient.get(
      `/library/search?q=${encodeURIComponent(query)}&language=${normalizeFrontendLanguage(language)}&limit=${limit}&category=${category}`
    );
    return response.data;
  },

  getBook: async (bookId: string, source = "open_library") => {
    const response = await apiClient.get(`/library/book/${bookId}?source=${source}`);
    return response.data;
  },

  getChapter: async (bookId: string, chapterNum: number, source = "open_library") => {
    const response = await apiClient.get(
      `/library/book/${bookId}/chapter/${chapterNum}?source=${source}`
    );
    return response.data;
  },

  getPopularBooks: async (language: string) => {
    const response = await apiClient.get(`/library/popular?language=${normalizeFrontendLanguage(language)}`);
    return response.data;
  },

  saveBookmark: async (
    userId: number,
    bookId: string,
    bookTitle: string,
    chapterNum: number,
    positionSeconds: number,
    source = "open_library"
  ) => {
    const response = await apiClient.post("/library/bookmark", {
      user_id: userId,
      book_id: bookId,
      book_title: bookTitle,
      chapter_num: chapterNum,
      position_seconds: positionSeconds,
      source
    });
    return response.data;
  },

  getBookmark: async (userId: number, bookId: string, source = "open_library") => {
    const response = await apiClient.get(`/library/bookmark/${userId}/${bookId}?source=${source}`);
    return response.data;
  },

  getRecent: async (userId: number) => {
    const response = await apiClient.get(`/library/recent/${userId}`);
    return response.data;
  }
};

export async function scanBook(image: unknown, userId: string) {
  const formData = new FormData();
  formData.append("image", image as Blob);
  formData.append("user_id", userId);

  const response = await apiClient.post("/ocr/scan", formData, {
    headers: {
      "Content-Type": "multipart/form-data"
    }
  });

  return response.data;
}

export async function askBook(bookId: string, question: string, language: Language) {
  const response = await apiClient.post<{ response: string }>("/qa/chat", {
    user_message: question,
    language: normalizeFrontendLanguage(language),
    book_context: bookId
  });

  return { answer: response.data.response };
}

export function getMockScanResult(): ScanResult {
  return {
    text: "Ce chapitre raconte le voyage du personnage principal. Il apprend a reconnaitre les signes, a avancer malgre la peur et a ecouter la voix qui le guide.",
    language: "french",
    confidence: 0.92
  };
}
