export type Language = "darija" | "ar" | "fr";

export type SmartMode = "normal" | "malvoyant" | "dyslexie" | "aveugle";

export interface UserProfile {
  id: string;
  name: string;
  email: string;
  language: Language;
  voice: "male" | "female";
  speed: number;
  smartMode: SmartMode;
  onboardingDone: boolean;
}

export interface SmartModeAnswers {
  vision?: "good" | "low_vision" | "blind";
  reading?: "easy" | "sometimes" | "difficult";
  help?: "none" | "sometimes" | "often";
}
