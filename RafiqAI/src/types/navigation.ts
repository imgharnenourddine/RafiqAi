import { NavigatorScreenParams } from "@react-navigation/native";

import { Book } from "./book";

export type RootStackParamList = {
  Splash: undefined;
  SmartModeOnboarding: undefined;
  MainTabs: NavigatorScreenParams<BottomTabParamList> | undefined;
  ScanBook: { autoCamera?: boolean } | undefined;
  Reading:
    | {
        bookId?: string;
        bookTitle?: string;
        author?: string;
        coverUrl?: string;
        progress?: number;
        source?: "open_library" | "gutenberg" | string;
        chapter?: number;
        position?: number;
        scannedText?: string;
        autoStartReading?: boolean;
      }
    | undefined;
  VoiceCommands: undefined;
  QA:
    | {
        bookId?: string;
        context?: string;
        chapterText?: string;
        sessionId?: number;
      }
    | undefined;
};

export type BottomTabParamList = {
  Home: undefined;
  Library: undefined;
  Voice: undefined;
  MyReadings: undefined;
  Profile: undefined;
};

export interface ReadingRoutePayload {
  book?: Book;
  scannedText?: string;
}
