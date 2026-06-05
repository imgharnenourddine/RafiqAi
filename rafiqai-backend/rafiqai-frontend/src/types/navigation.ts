import { NavigatorScreenParams } from "@react-navigation/native";

import { Book } from "./book";

export type RootStackParamList = {
  Splash: undefined;
  SmartModeOnboarding: undefined;
  MainTabs: NavigatorScreenParams<BottomTabParamList> | undefined;
  ScanBook: undefined;
  Reading: { bookId?: string; scannedText?: string } | undefined;
  VoiceCommands: undefined;
  QA: { bookId?: string } | undefined;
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
