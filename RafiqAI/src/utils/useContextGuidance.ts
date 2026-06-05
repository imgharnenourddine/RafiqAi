import { useFocusEffect } from "@react-navigation/native";
import * as Speech from "expo-speech";
import { useCallback, useRef } from "react";

import { agentService } from "../services/agentService";
import { BackendUser } from "../types/user";
import { getSpeechLocale } from "./language";

interface ContextGuidanceOptions {
  user: BackendUser | null;
  language: string;
  screen: string;
  message: string;
  allowGuest?: boolean;
  contextKey?: string;
  currentBookId?: string | null;
  currentBookTitle?: string | null;
  currentChapter?: number | null;
  currentPosition?: number;
  isReading?: boolean;
  isSpeaking?: boolean;
}

export function useContextGuidance({
  user,
  language,
  screen,
  message,
  allowGuest = false,
  contextKey,
  currentBookId,
  currentBookTitle,
  currentChapter,
  currentPosition = 0,
  isReading = false,
  isSpeaking = false
}: ContextGuidanceOptions) {
  const spokenKeys = useRef<Set<string>>(new Set());

  useFocusEffect(
    useCallback(() => {
      if ((!user && !allowGuest) || user?.voice_enabled === false || !message) return;

      const activeUser = user;
      const key = `${screen}:${contextKey || currentBookId || currentBookTitle || "default"}`;
      if (spokenKeys.current.has(key)) return;
      spokenKeys.current.add(key);

      let cancelled = false;
      async function speakGuidance() {
        let text = message;
        try {
          const result = await agentService.sendContext({
            event: "screen_focus",
            language,
            userId: activeUser?.id,
            disabilityType: activeUser?.disability_type || "none",
            voiceEnabled: activeUser?.voice_enabled !== false,
            currentScreen: screen,
            currentBookId,
            currentBookTitle,
            currentChapter,
            currentPosition,
            isReading,
            isSpeaking
          });
          text = result.action?.vocal_response || result.vocal_response || message;
        } catch {
          text = message;
        }

        if (!cancelled && text) {
          Speech.speak(text, {
            language: getSpeechLocale(language),
            rate: 0.9
          });
        }
      }

      void speakGuidance();
      return () => {
        cancelled = true;
      };
    }, [
      user,
      language,
      screen,
      message,
      allowGuest,
      contextKey,
      currentBookId,
      currentBookTitle,
      currentChapter,
      currentPosition,
      isReading,
      isSpeaking
    ])
  );
}
