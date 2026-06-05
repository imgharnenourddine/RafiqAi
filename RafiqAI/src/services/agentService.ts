import apiClient from "./api";
import { normalizeFrontendLanguage } from "../utils/language";

export const agentService = {
  sendCommand: async (
    commandText: string,
    language: string,
    userId?: number,
    currentScreen = "home",
    currentBookId?: string,
    disabilityType = "none",
    currentChapter?: number | null,
    currentPosition = 0
  ) => {
    const response = await apiClient.post("/agent/command", {
      voice_text: commandText,
      language: normalizeFrontendLanguage(language),
      user_id: userId ?? null,
      disability_type: disabilityType,
      current_screen: currentScreen,
      current_book_id: currentBookId ?? null,
      current_chapter: currentChapter ?? null,
      current_position: currentPosition,
      conversation_history: []
    });
    return response.data;
  },

  sendContext: async ({
    event,
    language,
    userId,
    disabilityType = "none",
    voiceEnabled = true,
    currentScreen,
    currentBookId,
    currentBookTitle,
    currentChapter,
    currentPosition = 0,
    isReading = false,
    isSpeaking = false
  }: {
    event: "app_open" | "screen_focus" | "wake_word" | "manual_command";
    language: string;
    userId?: number;
    disabilityType?: string;
    voiceEnabled?: boolean;
    currentScreen: string;
    currentBookId?: string | null;
    currentBookTitle?: string | null;
    currentChapter?: number | null;
    currentPosition?: number;
    isReading?: boolean;
    isSpeaking?: boolean;
  }) => {
    const response = await apiClient.post("/agent/command", {
      voice_text: event === "app_open" ? "APP_OPEN_CONTEXT" : "SCREEN_FOCUS_CONTEXT",
      event,
      language: normalizeFrontendLanguage(language),
      user_id: userId ?? null,
      disability_type: disabilityType,
      voice_enabled: voiceEnabled,
      current_screen: currentScreen,
      current_book_id: currentBookId ?? null,
      current_book_title: currentBookTitle ?? null,
      current_chapter: currentChapter ?? null,
      current_position: currentPosition,
      is_reading: isReading,
      is_speaking: isSpeaking,
      conversation_history: []
    });
    return response.data;
  },

  wake: async (userId?: number, language = "french") => {
    const response = await apiClient.post("/agent/wake", {
      user_id: userId ?? null,
      language: normalizeFrontendLanguage(language)
    });
    return response.data;
  },

  getStatus: async (userId: number) => {
    const response = await apiClient.get(`/agent/status/${userId}`);
    return response.data;
  }
};
