import { create } from "zustand";

import { VoiceCommandResponse, VoiceState } from "../types/voice";
import { getMockCommand } from "../services/voiceService";

interface VoiceStore {
  state: VoiceState;
  lastTranscript?: string;
  lastResponse?: string;
  error?: string;
  setState: (state: VoiceState) => void;
  clearError: () => void;
  simulateCommand: (command: string) => Promise<VoiceCommandResponse>;
}

export const useVoiceStore = create<VoiceStore>((set) => ({
  state: "idle",
  lastTranscript: undefined,
  lastResponse: undefined,
  error: undefined,
  setState: (state) => set({ state }),
  clearError: () => set({ error: undefined }),
  simulateCommand: async (command) => {
    set({ state: "processing", error: undefined });
    await new Promise((resolve) => setTimeout(resolve, 650));
    const response = getMockCommand(command);
    set({
      state: "speaking",
      lastTranscript: response.transcript,
      lastResponse: response.responseText
    });
    setTimeout(() => useVoiceStore.setState({ state: "idle" }), 1200);
    return response;
  }
}));
