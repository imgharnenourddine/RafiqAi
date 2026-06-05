export type Language = "french" | "english";

export type SmartMode = "normal" | "malvoyant" | "dyslexie" | "aveugle";

export interface UserProfile {
  id: string;
  name: string;
  email: string;
  language: Language;
  voice: "male" | "female";
  voice_enabled: boolean;
  speed: number;
  smartMode: SmartMode;
  onboardingDone: boolean;
}

export interface SmartModeAnswers {
  vision?: "good" | "low_vision" | "blind";
  reading?: "easy" | "sometimes" | "difficult";
  help?: "none" | "sometimes" | "often";
}

export interface BackendUser {
  id: number;
  first_name: string;
  mother_name?: string;
  voice_signature: string;
  disability_type: "visual" | "dyslexic" | "illiterate" | "none";
  language_preference: "french" | "english";
  voice_enabled?: boolean;
  is_new_user?: boolean;
  last_seen_at?: string;
}
