import AsyncStorage from "@react-native-async-storage/async-storage";

import apiClient, { TOKEN_STORAGE_KEY } from "./api";

const USER_KEY = "rafiqai_user_data";

export const authService = {
  firstContact: async (voiceText: string) => {
    const response = await apiClient.post("/agent/first-contact", {
      voice_text: voiceText,
      is_first_time: true
    });
    return response.data;
  },

  selectLanguage: async (language: string, voiceText: string) => {
    const response = await apiClient.post("/agent/select-language", {
      language,
      voice_text: voiceText
    });
    return response.data;
  },

  getQuestions: async (language = "french") => {
    const response = await apiClient.get(`/auth/questions?language=${language}`);
    return response.data;
  },

  answerQuestion: async (questionIndex: number, voiceAnswer: string, language: string) => {
    const response = await apiClient.post("/auth/answer-question", {
      question_index: questionIndex,
      voice_answer: voiceAnswer,
      language
    });
    return response.data;
  },

  identifyUser: async (answers: string[], detectedLanguage: string) => {
    const response = await apiClient.post("/auth/identify", {
      answers,
      detected_language: detectedLanguage
    });

    if (response.data.success && response.data.token) {
      await AsyncStorage.setItem(TOKEN_STORAGE_KEY, response.data.token);
      await AsyncStorage.setItem(USER_KEY, JSON.stringify(response.data.user));
    }

    return response.data;
  },

  verifyStoredToken: async () => {
    try {
      const token = await AsyncStorage.getItem(TOKEN_STORAGE_KEY);
      if (!token) return { valid: false };

      const response = await apiClient.post("/auth/verify-token", { token });
      if (response.data.valid && response.data.new_token) {
        await AsyncStorage.setItem(TOKEN_STORAGE_KEY, response.data.new_token);
      }
      if (response.data.valid && response.data.user) {
        await AsyncStorage.setItem(USER_KEY, JSON.stringify(response.data.user));
      }
      return response.data;
    } catch {
      return { valid: false };
    }
  },

  logout: async (userId: number) => {
    try {
      await apiClient.post("/auth/logout", { user_id: userId });
    } finally {
      await AsyncStorage.removeItem(TOKEN_STORAGE_KEY);
      await AsyncStorage.removeItem(USER_KEY);
    }
  },

  updateVoiceEnabled: async (userId: number, voiceEnabled: boolean) => {
    const response = await apiClient.patch(`/auth/user/${userId}/voice-enabled`, {
      voice_enabled: voiceEnabled
    });
    if (response.data?.user) {
      await AsyncStorage.setItem(USER_KEY, JSON.stringify(response.data.user));
    }
    return response.data;
  },

  getStoredUser: async () => {
    const data = await AsyncStorage.getItem(USER_KEY);
    return data ? JSON.parse(data) : null;
  }
};
