import apiClient from "./api";
import { normalizeFrontendLanguage } from "../utils/language";

export const readingSessionService = {
  startSession: async (userId: number, bookId: string, bookTitle: string, language: string) => {
    const response = await apiClient.post("/voice/session/start", {
      user_id: userId,
      book_id: bookId,
      book_title: bookTitle,
      language: normalizeFrontendLanguage(language)
    });
    return response.data;
  },

  updateProgress: async (sessionId: number, positionSeconds: number, chapterNum: number) => {
    const response = await apiClient.put(`/voice/session/${sessionId}/update`, {
      position_seconds: Math.round(positionSeconds),
      chapter_num: chapterNum
    });
    return response.data;
  },

  getResumeList: async (userId: number) => {
    const response = await apiClient.get(`/voice/session/resume/${userId}`);
    return response.data;
  },

  getPreferences: async (userId: number) => {
    const response = await apiClient.get(`/voice/preferences/${userId}`);
    return response.data;
  },

  updatePreferences: async (userId: number, preferences: object) => {
    const response = await apiClient.put(`/voice/preferences/${userId}`, preferences);
    return response.data;
  }
};
