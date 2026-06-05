import { create } from "zustand";

import { authService } from "../services/authService";
import { BackendUser, Language, SmartMode, UserProfile } from "../types/user";

interface UserState {
  profile: UserProfile;
  user: BackendUser | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  isIdentifying: boolean;
  currentQuestionIndex: number;
  collectedAnswers: string[];
  welcomeMessage: string | null;
  detectedLanguage: string;
  error: string | null;

  setUser: (user: BackendUser) => void;
  setLoading: (value: boolean) => void;
  setDetectedLanguage: (language: string) => void;
  addAnswer: (answer: string) => void;
  resetAnswers: () => void;
  nextQuestion: () => void;
  setQuestionIndex: (index: number) => void;
  setWelcomeMessage: (message: string | null) => void;
  setError: (error: string | null) => void;
  checkAutoLogin: () => Promise<any>;

  setLanguage: (language: Language) => void;
  setVoice: (voice: "male" | "female") => void;
  setVoiceEnabled: (value: boolean) => Promise<void>;
  setSpeed: (speed: number) => void;
  setSmartMode: (smartMode: SmartMode) => void;
  completeOnboarding: () => void;
  logout: () => Promise<void>;
}

const defaultProfile: UserProfile = {
  id: "user_rafiq_local",
  name: "Salma",
  email: "salma@example.com",
  language: "french",
  voice: "female",
  voice_enabled: true,
  speed: 1,
  smartMode: "normal",
  onboardingDone: false
};

function backendLanguageToUi(language: BackendUser["language_preference"]): Language {
  return language === "english" ? "english" : "french";
}

function backendDisabilityToMode(disability: BackendUser["disability_type"]): SmartMode {
  if (disability === "visual") return "malvoyant";
  if (disability === "dyslexic") return "dyslexie";
  return "normal";
}

function profileFromUser(user: BackendUser, current: UserProfile): UserProfile {
  return {
    ...current,
    id: String(user.id),
    name: user.first_name,
    email: current.email,
    language: backendLanguageToUi(user.language_preference),
    voice_enabled: user.voice_enabled !== false,
    smartMode: backendDisabilityToMode(user.disability_type),
    onboardingDone: true
  };
}

export const useUserStore = create<UserState>((set, get) => ({
  profile: defaultProfile,
  user: null,
  isAuthenticated: false,
  isLoading: true,
  isIdentifying: false,
  currentQuestionIndex: 0,
  collectedAnswers: [],
  welcomeMessage: null,
  detectedLanguage: "french",
  error: null,

  setUser: (user) =>
    set((state) => ({
      user,
      profile: profileFromUser(user, state.profile),
      isAuthenticated: true,
      isLoading: false
    })),

  setLoading: (value) => set({ isLoading: value }),
  setDetectedLanguage: (language) => set({ detectedLanguage: language }),
  addAnswer: (answer) => set((state) => ({ collectedAnswers: [...state.collectedAnswers, answer] })),
  resetAnswers: () => set({ collectedAnswers: [], currentQuestionIndex: 0 }),
  nextQuestion: () => set((state) => ({ currentQuestionIndex: state.currentQuestionIndex + 1 })),
  setQuestionIndex: (index) => set({ currentQuestionIndex: index }),
  setWelcomeMessage: (message) => set({ welcomeMessage: message }),
  setError: (error) => set({ error }),

  checkAutoLogin: async () => {
    set({ isLoading: true });
    const result = await authService.verifyStoredToken();

    if (result.valid && result.user) {
      const user = result.user as BackendUser;
      set((state) => ({
        user,
        profile: profileFromUser(user, state.profile),
        isAuthenticated: true,
        isLoading: false
      }));
    } else {
      set({ isLoading: false, isAuthenticated: false, user: null });
    }

    return result;
  },

  setLanguage: (language) => set((state) => ({ profile: { ...state.profile, language } })),
  setVoice: (voice) => set((state) => ({ profile: { ...state.profile, voice } })),
  setVoiceEnabled: async (value) => {
    const currentUser = get().user;
    set((state) => ({
      user: state.user ? { ...state.user, voice_enabled: value } : state.user,
      profile: { ...state.profile, voice_enabled: value }
    }));

    if (!currentUser?.id) return;
    try {
      const result = await authService.updateVoiceEnabled(currentUser.id, value);
      if (result?.user) {
        const user = result.user as BackendUser;
        set((state) => ({
          user,
          profile: profileFromUser(user, state.profile),
          error: null
        }));
      }
    } catch {
      set({ error: "Impossible de sauvegarder la preference vocale." });
    }
  },
  setSpeed: (speed) => set((state) => ({ profile: { ...state.profile, speed } })),
  setSmartMode: (smartMode) => set((state) => ({ profile: { ...state.profile, smartMode } })),
  completeOnboarding: () => set((state) => ({ profile: { ...state.profile, onboardingDone: true } })),

  logout: async () => {
    const { user } = get();
    if (user) await authService.logout(user.id);
    set({
      profile: defaultProfile,
      user: null,
      isAuthenticated: false,
      welcomeMessage: null,
      collectedAnswers: [],
      currentQuestionIndex: 0
    });
  }
}));
