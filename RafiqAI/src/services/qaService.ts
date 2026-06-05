import apiClient from "./api";
import { getLocalizedText, normalizeFrontendLanguage } from "../utils/language";

export const qaService = {
  askQuestion: async (
    question: string,
    bookContext: string,
    language: string,
    _userId?: number,
    disabilityType = "none"
  ) => {
    const response = await apiClient.post("/qa/chat", {
      user_message: question,
      book_context: bookContext,
      language: normalizeFrontendLanguage(language),
      disability_type: disabilityType,
      conversation_history: []
    });
    return {
      ...response.data,
      answer: response.data.response || response.data.answer || getLocalizedText(undefined, language, "Je n'ai pas encore de réponse claire.")
    };
  },

  simplifyText: async (text: string, language: string, disabilityType = "none") => {
    const response = await apiClient.post("/qa/simplify", {
      text,
      language: normalizeFrontendLanguage(language),
      disability_type: disabilityType,
      conversation_history: []
    });
    return response.data;
  },

  sendVoiceCommand: async (commandText: string, language: string, sessionId?: number) => {
    const response = await apiClient.post("/qa/command", {
      voice_text: commandText,
      language: normalizeFrontendLanguage(language),
      session_id: sessionId ?? null,
      conversation_history: []
    });
    return response.data;
  }
};
