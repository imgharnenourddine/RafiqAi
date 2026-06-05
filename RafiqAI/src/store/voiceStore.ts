import { create } from "zustand";

import { getMockCommand } from "../services/voiceService";
import { VoiceCommandResponse, VoiceState } from "../types/voice";

interface VoiceStore {
  state: VoiceState;
  isListening: boolean;
  isActivated: boolean;
  transcript: string;
  isSpeaking: boolean;
  lastAction: string | null;
  lastFrontendCommand: unknown | null;
  lastTranscript?: string;
  lastResponse?: string;
  error?: string;

  setState: (state: VoiceState) => void;
  setListening: (value: boolean) => void;
  setActivated: (value: boolean) => void;
  setTranscript: (text: string) => void;
  setSpeaking: (value: boolean) => void;
  setLastAction: (action: string) => void;
  setFrontendCommand: (command: unknown) => void;
  setLastResponse: (response: string) => void;
  setError: (error: string | undefined) => void;
  clearError: () => void;
  simulateCommand: (command: string) => Promise<VoiceCommandResponse>;
  reset: () => void;
}

export const useVoiceStore = create<VoiceStore>((set) => ({
  state: "idle",
  isListening: false,
  isActivated: false,
  transcript: "",
  isSpeaking: false,
  lastAction: null,
  lastFrontendCommand: null,
  lastTranscript: undefined,
  lastResponse: undefined,
  error: undefined,

  setState: (state) =>
    set({
      state,
      isListening: state === "listening",
      isSpeaking: state === "speaking"
    }),
  setListening: (value) => set({ isListening: value, state: value ? "listening" : "idle" }),
  setActivated: (value) => set({ isActivated: value }),
  setTranscript: (text) => set({ transcript: text, lastTranscript: text }),
  setSpeaking: (value) => set({ isSpeaking: value, state: value ? "speaking" : "idle" }),
  setLastAction: (action) => set({ lastAction: action }),
  setFrontendCommand: (command) => set({ lastFrontendCommand: command }),
  setLastResponse: (response) => set({ lastResponse: response }),
  setError: (error) => set({ error }),
  clearError: () => set({ error: undefined }),

  simulateCommand: async (command) => {
    set({ state: "processing", error: undefined });
    await new Promise((resolve) => setTimeout(resolve, 650));
    const response = getMockCommand(command);
    set({
      state: "speaking",
      isSpeaking: true,
      transcript: response.transcript,
      lastTranscript: response.transcript,
      lastResponse: response.responseText,
      lastAction: response.intent,
      lastFrontendCommand: response.action ?? null
    });
    setTimeout(() => useVoiceStore.setState({ state: "idle", isSpeaking: false }), 1200);
    return response;
  },

  reset: () =>
    set({
      state: "idle",
      isListening: false,
      isActivated: false,
      transcript: "",
      isSpeaking: false,
      lastAction: null,
      lastFrontendCommand: null,
      lastTranscript: undefined,
      lastResponse: undefined,
      error: undefined
    })
}));
