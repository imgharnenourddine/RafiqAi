import Constants from "expo-constants";
import { Platform } from "react-native";

type SpeechResultsEvent = { value?: string[] };
type SpeechErrorEvent = { error?: unknown };

interface VoiceModule {
  start: (locale: string) => Promise<void>;
  stop: () => Promise<void>;
  destroy: () => Promise<void>;
  onSpeechResults?: (event: SpeechResultsEvent) => void;
  onSpeechError?: (event: SpeechErrorEvent) => void;
  onSpeechEnd?: () => void;
}

const noop = async () => undefined;
let voiceModuleAvailable = false;
let foregroundResultsHandler: ((event: SpeechResultsEvent) => void) | undefined;
let foregroundErrorHandler: ((event: SpeechErrorEvent) => void) | undefined;
let foregroundEndHandler: (() => void) | undefined;
const globalResultsHandlers = new Set<(event: SpeechResultsEvent) => void>();
const globalErrorHandlers = new Set<(event: SpeechErrorEvent) => void>();
const globalEndHandlers = new Set<() => void>();

function emitSpeechResults(event: SpeechResultsEvent) {
  foregroundResultsHandler?.(event);
  globalResultsHandlers.forEach((handler) => handler(event));
}

function emitSpeechError(event: SpeechErrorEvent) {
  foregroundErrorHandler?.(event);
  globalErrorHandlers.forEach((handler) => handler(event));
}

function emitSpeechEnd() {
  foregroundEndHandler?.();
  globalEndHandlers.forEach((handler) => handler());
}

function createFallback(): VoiceModule {
  return {
    start: async () => {
      console.warn("Voice recognition is not available in Expo Go. Use a development build to test speech-to-text.");
    },
    stop: noop,
    destroy: noop,
    get onSpeechResults() {
      return foregroundResultsHandler;
    },
    set onSpeechResults(handler) {
      foregroundResultsHandler = handler;
    },
    get onSpeechError() {
      return foregroundErrorHandler;
    },
    set onSpeechError(handler) {
      foregroundErrorHandler = handler;
    },
    get onSpeechEnd() {
      return foregroundEndHandler;
    },
    set onSpeechEnd(handler) {
      foregroundEndHandler = handler;
    }
  };
}

function createWebVoice(): VoiceModule {
  let recognition: any = null;
  const webVoice: VoiceModule = {
    start: async (locale: string) => {
      const browser = globalThis as any;
      const Recognition =
        browser.SpeechRecognition ||
        browser.webkitSpeechRecognition ||
        browser.window?.SpeechRecognition ||
        browser.window?.webkitSpeechRecognition;

      if (!Recognition) {
        throw new Error("Web Speech Recognition is not available in this browser.");
      }

      if (recognition) {
        recognition.abort?.();
      }

      recognition = new Recognition();
      recognition.lang = locale;
      recognition.continuous = false;
      recognition.interimResults = true;
      recognition.maxAlternatives = 1;
      recognition.onresult = (event: any) => {
        const transcripts: string[] = [];
        const startIndex = Math.max(0, event.resultIndex ?? 0);
        for (let index = startIndex; index < event.results.length; index += 1) {
          const transcript = event.results?.[index]?.[0]?.transcript;
          if (transcript) transcripts.push(transcript);
        }
        const text = transcripts.join(" ").trim();
        if (text) {
          console.log("[RafiqAI voice] heard:", text);
          emitSpeechResults({ value: [text] });
        }
      };
      recognition.onerror = (event: unknown) => {
        console.warn("[RafiqAI voice] recognition error:", event);
        emitSpeechError({ error: event });
      };
      recognition.onstart = () => {
        console.log("[RafiqAI voice] recognition start");
      };
      recognition.onaudiostart = () => {
        console.log("[RafiqAI voice] audio start");
      };
      recognition.onspeechstart = () => {
        console.log("[RafiqAI voice] speech start");
      };
      recognition.onspeechend = () => {
        console.log("[RafiqAI voice] speech end");
      };
      recognition.onend = () => {
        console.log("[RafiqAI voice] recognition ended");
        emitSpeechEnd();
      };
      recognition.onnomatch = () => {
        console.warn("[RafiqAI voice] no speech match");
      };
      recognition.start();
    },
    stop: async () => {
      recognition?.stop?.();
    },
    destroy: async () => {
      recognition?.abort?.();
      recognition = null;
    },
    get onSpeechResults() {
      return foregroundResultsHandler;
    },
    set onSpeechResults(handler) {
      foregroundResultsHandler = handler;
    },
    get onSpeechError() {
      return foregroundErrorHandler;
    },
    set onSpeechError(handler) {
      foregroundErrorHandler = handler;
    },
    get onSpeechEnd() {
      return foregroundEndHandler;
    },
    set onSpeechEnd(handler) {
      foregroundEndHandler = handler;
    }
  };
  return webVoice;
}

function wrapNativeVoice(nativeVoice: VoiceModule): VoiceModule {
  nativeVoice.onSpeechResults = emitSpeechResults;
  nativeVoice.onSpeechError = emitSpeechError;
  nativeVoice.onSpeechEnd = emitSpeechEnd;

  return {
    start: nativeVoice.start.bind(nativeVoice),
    stop: nativeVoice.stop.bind(nativeVoice),
    destroy: nativeVoice.destroy.bind(nativeVoice),
    get onSpeechResults() {
      return foregroundResultsHandler;
    },
    set onSpeechResults(handler) {
      foregroundResultsHandler = handler;
    },
    get onSpeechError() {
      return foregroundErrorHandler;
    },
    set onSpeechError(handler) {
      foregroundErrorHandler = handler;
    },
    get onSpeechEnd() {
      return foregroundEndHandler;
    },
    set onSpeechEnd(handler) {
      foregroundEndHandler = handler;
    }
  };
}

function loadVoice(): VoiceModule {
  if (Platform.OS === "web") {
    const browser = globalThis as any;
    const Recognition =
      browser.SpeechRecognition ||
      browser.webkitSpeechRecognition ||
      browser.window?.SpeechRecognition ||
      browser.window?.webkitSpeechRecognition;
    voiceModuleAvailable = Boolean(Recognition);
    return voiceModuleAvailable ? createWebVoice() : createFallback();
  }

  if (Constants.appOwnership === "expo") {
    voiceModuleAvailable = false;
    return createFallback();
  }

  try {
    // eslint-disable-next-line @typescript-eslint/no-var-requires
    const mod = require("@react-native-voice/voice");
    voiceModuleAvailable = true;
    return wrapNativeVoice(mod.default || mod);
  } catch {
    voiceModuleAvailable = false;
    return createFallback();
  }
}

export const Voice = loadVoice();
export const isVoiceRecognitionAvailable = voiceModuleAvailable;

export function addSpeechResultsListener(handler: (event: SpeechResultsEvent) => void) {
  globalResultsHandlers.add(handler);
  return () => globalResultsHandlers.delete(handler);
}

export function addSpeechErrorListener(handler: (event: SpeechErrorEvent) => void) {
  globalErrorHandlers.add(handler);
  return () => globalErrorHandlers.delete(handler);
}

export function addSpeechEndListener(handler: () => void) {
  globalEndHandlers.add(handler);
  return () => globalEndHandlers.delete(handler);
}
