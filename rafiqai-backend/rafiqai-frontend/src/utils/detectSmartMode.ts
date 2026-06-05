import { SmartMode, SmartModeAnswers } from "../types/user";

export function detectSmartMode(answers: SmartModeAnswers): SmartMode {
  if (answers.vision === "blind") return "aveugle";
  if (answers.vision === "low_vision") return "malvoyant";
  if (answers.reading === "difficult") return "dyslexie";
  return "normal";
}

export function getModeLabel(mode: SmartMode) {
  switch (mode) {
    case "malvoyant":
      return "Mode Malvoyant";
    case "dyslexie":
      return "Mode Dyslexie";
    case "aveugle":
      return "Mode Aveugle";
    default:
      return "Mode Normal";
  }
}

export function getModeScale(mode: SmartMode) {
  if (mode === "aveugle") return 1.18;
  if (mode === "malvoyant") return 1.14;
  if (mode === "dyslexie") return 1.08;
  return 1;
}
