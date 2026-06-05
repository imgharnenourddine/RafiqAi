import { NavigationProp } from "@react-navigation/native";

import { RootStackParamList } from "../types/navigation";

type ExecuteOptions = {
  bookId?: string | null;
  bookTitle?: string | null;
  source?: string | null;
  chapterText?: string | null;
};

export function executeFrontendCommand(
  command: any,
  navigation: NavigationProp<RootStackParamList>,
  options: ExecuteOptions = {}
) {
  if (!command) return false;

  const action = command.action || command.type;
  const target = command.navigate || command.screen || action;
  const bookId = command.book_id || command.bookId || options.bookId || undefined;
  const bookTitle = command.book_title || command.bookTitle || options.bookTitle || undefined;
  const source = command.source || options.source || undefined;
  const chapter = command.chapter || command.chapter_num || undefined;
  const position = command.position_seconds || command.position || undefined;

  switch (target) {
    case "HomeScreen":
    case "NAVIGATE_HOME":
      navigation.navigate("MainTabs", { screen: "Home" });
      return true;
    case "LibraryScreen":
    case "NAVIGATE_LIBRARY":
      navigation.navigate("MainTabs", { screen: "Library" });
      return true;
    case "VoiceAssistantScreen":
      navigation.navigate("MainTabs", { screen: "Voice" });
      return true;
    case "MyReadingsScreen":
      navigation.navigate("MainTabs", { screen: "MyReadings" });
      return true;
    case "ProfileScreen":
    case "NAVIGATE_PROFILE":
      navigation.navigate("MainTabs", { screen: "Profile" });
      return true;
    case "ScanBookScreen":
    case "NAVIGATE_SCANNER":
      navigation.navigate("ScanBook", {
        autoCamera: Boolean(command.autoCamera || command.open_camera || command.action === "open_camera")
      });
      return true;
    case "ReadingScreen":
    case "START_READING":
      navigation.navigate("Reading", {
        bookId,
        bookTitle,
        source,
        chapter,
        position,
        scannedText: command.scannedText,
        autoStartReading: Boolean(command.auto_start_reading || command.autoStartReading)
      });
      return true;
    case "QAScreen":
    case "EXPLAIN_WORD":
      navigation.navigate("QA", {
        bookId,
        context: command.context,
        chapterText: command.chapterText || options.chapterText || undefined,
        sessionId: command.session_id || command.sessionId || undefined
      });
      return true;
    case "VoiceCommandsScreen":
      navigation.navigate("VoiceCommands");
      return true;
    default:
      return false;
  }
}
