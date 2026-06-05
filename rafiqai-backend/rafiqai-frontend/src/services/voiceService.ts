import { api } from "./api";
import { VoiceCommandResponse } from "../types/voice";

export async function sendCommand(audio: unknown, userId: string, currentScreen: string) {
  const formData = new FormData();
  formData.append("audio", audio as Blob);
  formData.append("userId", userId);
  formData.append("currentScreen", currentScreen);

  const response = await api.post<VoiceCommandResponse>("/voice/command", formData, {
    headers: {
      "Content-Type": "multipart/form-data"
    }
  });

  return response.data;
}

export function getMockCommand(command: string): VoiceCommandResponse {
  const normalized = command.toLowerCase();

  if (normalized.includes("scanne") || normalized.includes("scan")) {
    return {
      transcript: "Rafiq, scanne un livre",
      intent: "scan_book",
      responseText: "D'accord, j'ouvre la camera.",
      action: { type: "NAVIGATE", screen: "ScanBook" }
    };
  }

  if (normalized.includes("bibliotheque") || normalized.includes("histoire")) {
    return {
      transcript: "Rafiq, cherche un livre sur l'histoire du Maroc",
      intent: "open_library",
      responseText: "Voici des livres qui peuvent t'interesser.",
      action: { type: "NAVIGATE", screen: "Library" }
    };
  }

  if (normalized.includes("question") || normalized.includes("explique")) {
    return {
      transcript: "Rafiq, explique ce mot",
      intent: "ask_question",
      responseText: "Pose ta question, je t'ecoute.",
      action: { type: "NAVIGATE", screen: "QA" }
    };
  }

  return {
    transcript: "Rafiq, continue ma lecture",
    intent: "continue_reading",
    responseText: "Je reprends ta lecture.",
    action: { type: "NAVIGATE", screen: "Reading" }
  };
}
