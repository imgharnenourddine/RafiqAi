import AsyncStorage from "@react-native-async-storage/async-storage";
import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";

import { Language, SmartMode, UserProfile } from "../types/user";

interface UserState {
  profile: UserProfile;
  setLanguage: (language: Language) => void;
  setVoice: (voice: "male" | "female") => void;
  setSpeed: (speed: number) => void;
  setSmartMode: (smartMode: SmartMode) => void;
  completeOnboarding: () => void;
  logout: () => void;
}

const defaultProfile: UserProfile = {
  id: "user_rafiq_local",
  name: "Salma",
  email: "salma@example.com",
  language: "darija",
  voice: "female",
  speed: 1,
  smartMode: "normal",
  onboardingDone: false
};

export const useUserStore = create<UserState>()(
  persist(
    (set) => ({
      profile: defaultProfile,
      setLanguage: (language) => set((state) => ({ profile: { ...state.profile, language } })),
      setVoice: (voice) => set((state) => ({ profile: { ...state.profile, voice } })),
      setSpeed: (speed) => set((state) => ({ profile: { ...state.profile, speed } })),
      setSmartMode: (smartMode) => set((state) => ({ profile: { ...state.profile, smartMode } })),
      completeOnboarding: () =>
        set((state) => ({ profile: { ...state.profile, onboardingDone: true } })),
      logout: () => set({ profile: defaultProfile })
    }),
    {
      name: "rafiqai-user",
      storage: createJSONStorage(() => AsyncStorage)
    }
  )
);
