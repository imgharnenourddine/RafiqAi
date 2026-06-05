import { Audio } from "expo-av";
import * as Speech from "expo-speech";

import { api } from "./api";
import { Language } from "../types/user";

export async function requestTtsAudio(text: string, language: Language, voice: "male" | "female", speed: number) {
  const response = await api.post<{ audioUrl: string }>("/tts", {
    text,
    language,
    voice,
    speed
  });

  return response.data.audioUrl;
}

export async function speakText(text: string, language: Language, speed = 1) {
  Speech.stop();
  Speech.speak(text, {
    language: language === "ar" ? "ar" : "fr-FR",
    rate: speed
  });
}

export async function playAudioUrl(audioUrl: string) {
  const { sound } = await Audio.Sound.createAsync({ uri: audioUrl }, { shouldPlay: true });
  return sound;
}
