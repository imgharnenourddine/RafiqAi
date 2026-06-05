import { Language } from "./user";

export interface Book {
  id: string;
  title: string;
  author: string;
  coverUrl?: string;
  cover_url?: string | null;
  progress: number;
  progressLabel?: string;
  currentChapter?: string;
  language?: Language | string;
  category?: string;
  status?: "reading" | "finished" | "bookmarked";
  description?: string;
  source?: "open_library" | "gutenberg" | string;
  available?: boolean;
  year?: number | null;
  pages?: number | null;
}

export interface ScanResult {
  text: string;
  language: Language;
  confidence: number;
}
