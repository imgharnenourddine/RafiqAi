import { api } from "./api";
import { ScanResult } from "../types/book";
import { Language } from "../types/user";

export async function scanBook(image: unknown, userId: string) {
  const formData = new FormData();
  formData.append("image", image as Blob);
  formData.append("userId", userId);

  const response = await api.post<ScanResult>("/book/scan", formData, {
    headers: {
      "Content-Type": "multipart/form-data"
    }
  });

  return response.data;
}

export async function askBook(bookId: string, question: string, language: Language) {
  const response = await api.post<{ answer: string }>("/book/ask", {
    bookId,
    question,
    language
  });

  return response.data;
}

export function getMockScanResult(): ScanResult {
  return {
    text: "Ce chapitre raconte le voyage du personnage principal. Il apprend a reconnaitre les signes, a avancer malgre la peur et a ecouter la voix qui le guide.",
    language: "fr",
    confidence: 0.92
  };
}
