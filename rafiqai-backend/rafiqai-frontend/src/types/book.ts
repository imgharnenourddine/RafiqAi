import { Language } from "./user";

export interface Book {
  id: string;
  title: string;
  author: string;
  coverUrl: string;
  progress: number;
  currentChapter?: string;
  language?: Language;
  category?: string;
  status?: "reading" | "finished" | "bookmarked";
  description?: string;
}

export interface ScanResult {
  text: string;
  language: Language;
  confidence: number;
}
