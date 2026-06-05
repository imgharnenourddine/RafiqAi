import * as Speech from "expo-speech";
import { useCallback, useEffect, useRef } from "react";

import { agentService } from "../services/agentService";
import {
  Voice,
  addSpeechEndListener,
  addSpeechErrorListener,
  addSpeechResultsListener,
  isVoiceRecognitionAvailable
} from "../services/voiceRecognition";
import { useReadingStore } from "../store/readingStore";
import { useUserStore } from "../store/userStore";
import { useVoiceStore } from "../store/voiceStore";
import { executeFrontendCommand } from "../utils/executeFrontendCommand";
import { getLocalizedText, getSpeechLocale, normalizeFrontendLanguage } from "../utils/language";

type Props = {
  navigationRef: any;
  routeName: string;
};

const SEND_INTERVAL_MS = 3000;
const RESTART_DELAY_MS = 800;

const screenNameMap: Record<string, string> = {
  Home: "HomeScreen",
  Library: "LibraryScreen",
  Voice: "VoiceAssistantScreen",
  MyReadings: "MyReadingsScreen",
  Profile: "ProfileScreen",
  ScanBook: "ScanBookScreen",
  Reading: "ReadingScreen",
  QA: "QAScreen"
};

const blockedScreens = new Set(["Splash", "SmartModeOnboarding"]);

export function GlobalVoiceAgent({ navigationRef, routeName }: Props) {
  const user = useUserStore((state) => state.user);
  const isAuthenticated = useUserStore((state) => state.isAuthenticated);
  const session = useReadingStore((state) => state.session);
  const setVoiceState = useVoiceStore((state) => state.setState);
  const setTranscript = useVoiceStore((state) => state.setTranscript);
  const setLastAction = useVoiceStore((state) => state.setLastAction);
  const setFrontendCommand = useVoiceStore((state) => state.setFrontendCommand);
  const setLastResponse = useVoiceStore((state) => state.setLastResponse);
  const setVoiceError = useVoiceStore((state) => state.setError);
  const bufferRef = useRef<string[]>([]);
  const listeningRef = useRef(false);
  const processingRef = useRef(false);
  const pausedForSpeechRef = useRef(false);
  const lastTranscriptRef = useRef("");
  const restartTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const flushTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const userRef = useRef(user);
  const sessionRef = useRef(session);

  useEffect(() => {
    userRef.current = user;
  }, [user]);

  useEffect(() => {
    sessionRef.current = session;
  }, [session]);

  const canListen = useCallback(() => {
    const activeUser = userRef.current;
    if (!isVoiceRecognitionAvailable || !isAuthenticated || !activeUser) return false;
    if (activeUser.voice_enabled === false) return false;
    return !blockedScreens.has(String(routeName || ""));
  }, [isAuthenticated, routeName]);

  const startListening = useCallback(() => {
    if (!canListen() || listeningRef.current || pausedForSpeechRef.current) return;
    const activeUser = userRef.current;
    const locale = getSpeechLocale(activeUser?.language_preference || "french");
    listeningRef.current = true;
    setVoiceState("listening");
    Voice.start(locale).catch(() => {
      listeningRef.current = false;
      setVoiceError("Micro non disponible ou bloque par le navigateur.");
      setVoiceState("idle");
    });
  }, [canListen, setVoiceError, setVoiceState]);

  const stopListening = useCallback(() => {
    listeningRef.current = false;
    setVoiceState("idle");
    Voice.stop().catch(() => undefined);
  }, [setVoiceState]);

  const restartListening = useCallback(() => {
    if (restartTimerRef.current) clearTimeout(restartTimerRef.current);
    restartTimerRef.current = setTimeout(() => {
      listeningRef.current = false;
      startListening();
    }, RESTART_DELAY_MS);
  }, [startListening]);

  const forceRestartFromGesture = useCallback(() => {
    if (!canListen() || pausedForSpeechRef.current || processingRef.current) return;
    listeningRef.current = false;
    Voice.stop()
      .catch(() => undefined)
      .finally(() => {
        setTimeout(startListening, 120);
      });
  }, [canListen, startListening]);

  const currentContext = useCallback(() => {
    const route = navigationRef.getCurrentRoute?.();
    const routeName = String(route?.name || "Home");
    const params = (route?.params || {}) as any;
    const currentSession = sessionRef.current;
    return {
      screen: screenNameMap[routeName] || routeName,
      bookId: currentSession?.bookId || params.bookId || null,
      bookTitle: currentSession?.bookTitle || params.bookTitle || null,
      chapter: currentSession?.chapterNum || params.chapter || null,
      position: currentSession?.positionSeconds || params.position || 0,
      chapterText: currentSession?.chapterText || params.chapterText || null
    };
  }, [navigationRef, routeName]);

  const speakAndResume = useCallback(
    (text: string, language: string) => {
      if (!text) {
        restartListening();
        return;
      }

      pausedForSpeechRef.current = true;
      stopListening();
      Speech.stop();
      Speech.speak(text, {
        language: getSpeechLocale(language),
        rate: 0.9,
        onDone: () => {
          pausedForSpeechRef.current = false;
          restartListening();
        },
        onStopped: () => {
          pausedForSpeechRef.current = false;
          restartListening();
        },
        onError: () => {
          pausedForSpeechRef.current = false;
          restartListening();
        }
      });
    },
    [restartListening, stopListening]
  );

  const flushVoiceBuffer = useCallback(async () => {
    if (processingRef.current) return;
    const activeUser = userRef.current;
    if (!activeUser || activeUser.voice_enabled === false) return;

    const text = bufferRef.current.join(" ").trim();
    bufferRef.current = [];
    if (!text) return;

    processingRef.current = true;
    setVoiceState("processing");
    setTranscript(text);
    setVoiceError(undefined);
    const language = normalizeFrontendLanguage(activeUser.language_preference);
    const context = currentContext();
    console.log("[RafiqAI voice] sending to agent:", text, context);

    try {
      const result = await agentService.sendCommand(
        text,
        language,
        activeUser.id,
        context.screen,
        context.bookId || undefined,
        activeUser.disability_type,
        context.chapter,
        context.position
      );
      const frontendCommand = result.action?.frontend_command || result.frontend_command;
      const vocalResponse = result.action?.vocal_response || result.vocal_response;
      const actionName = result.action?.action || result.action || "UNKNOWN";
      const message =
        getLocalizedText(vocalResponse, language) ||
        (frontendCommand
          ? language === "english"
            ? "Done."
            : "C'est fait."
          : language === "english"
            ? "I heard you, but I did not understand the command. Please say it another way."
            : "Je t'ai entendu, mais je n'ai pas compris la commande. Reformule s'il te plait.");

      console.log("[RafiqAI voice] agent response:", { actionName, frontendCommand, message });
      setLastAction(actionName);
      setFrontendCommand(frontendCommand || null);
      setLastResponse(message);

      if (frontendCommand) {
        executeFrontendCommand(frontendCommand, navigationRef as any, {
          bookId: context.bookId,
          bookTitle: context.bookTitle,
          chapterText: context.chapterText
        });
      }

      speakAndResume(message, language);
    } catch {
      const language = normalizeFrontendLanguage(userRef.current?.language_preference);
      const message =
        language === "english"
          ? "I heard you, but the assistant service is unavailable."
          : "Je t'ai entendu, mais le service assistant est indisponible.";
      console.warn("[RafiqAI voice] agent request failed");
      setVoiceError(message);
      setLastResponse(message);
      speakAndResume(
        message,
        language
      );
    } finally {
      processingRef.current = false;
    }
  }, [currentContext, navigationRef, restartListening, speakAndResume]);

  useEffect(() => {
    if (!canListen()) {
      stopListening();
      return;
    }

    startListening();
    const browserWindow = typeof window !== "undefined" ? window : undefined;
    const resumeFromUserGesture = () => forceRestartFromGesture();
    browserWindow?.addEventListener("pointerdown", resumeFromUserGesture);
    browserWindow?.addEventListener("keydown", resumeFromUserGesture);

    const interval = setInterval(() => {
      if (listeningRef.current && !pausedForSpeechRef.current && !processingRef.current) {
        listeningRef.current = false;
        Voice.stop().catch(() => undefined);
      }
      void flushVoiceBuffer();
    }, SEND_INTERVAL_MS);

    const removeResults = addSpeechResultsListener((event) => {
      if (!canListen() || pausedForSpeechRef.current) return;
      const text = event.value?.[0]?.trim();
      if (!text || text === lastTranscriptRef.current) return;
      console.log("[RafiqAI voice] buffered:", text);
      lastTranscriptRef.current = text;
      setTranscript(text);
      bufferRef.current.push(text);
      if (flushTimerRef.current) clearTimeout(flushTimerRef.current);
      flushTimerRef.current = setTimeout(() => {
        void flushVoiceBuffer();
      }, SEND_INTERVAL_MS);
    });

    const removeErrors = addSpeechErrorListener(() => {
      listeningRef.current = false;
      setVoiceError("Erreur micro. Je relance l'ecoute.");
      restartListening();
    });

    const removeEnd = addSpeechEndListener(() => {
      listeningRef.current = false;
      if (bufferRef.current.length) {
        void flushVoiceBuffer();
      }
      restartListening();
    });

    return () => {
      clearInterval(interval);
      removeResults();
      removeErrors();
      removeEnd();
      browserWindow?.removeEventListener("pointerdown", resumeFromUserGesture);
      browserWindow?.removeEventListener("keydown", resumeFromUserGesture);
      if (restartTimerRef.current) clearTimeout(restartTimerRef.current);
      if (flushTimerRef.current) clearTimeout(flushTimerRef.current);
      stopListening();
    };
  }, [canListen, flushVoiceBuffer, forceRestartFromGesture, restartListening, routeName, startListening, stopListening]);

  return null;
}
