import { NavigationProp, useNavigation } from "@react-navigation/native";
import * as Speech from "expo-speech";
import { Bell, BookOpen, Camera, HelpCircle, History, Library, Menu, Mic, Play } from "lucide-react-native";
import { useCallback, useEffect, useState } from "react";
import { Pressable, StyleSheet, Text, TextInput, View } from "react-native";

import { AccessibilityBadge } from "../components/AccessibilityBadge";
import { AppCard } from "../components/AppCard";
import { BookCard, Progress } from "../components/BookCard";
import { Screen } from "../components/Screen";
import { colors } from "../constants/colors";
import { agentService } from "../services/agentService";
import { Voice, isVoiceRecognitionAvailable } from "../services/voiceRecognition";
import { useReadingStore } from "../store/readingStore";
import { useUserStore } from "../store/userStore";
import { useVoiceStore } from "../store/voiceStore";
import { RootStackParamList } from "../types/navigation";
import { executeFrontendCommand } from "../utils/executeFrontendCommand";
import { getLocalizedText, getSpeechLocale, normalizeFrontendLanguage } from "../utils/language";
import { useContextGuidance } from "../utils/useContextGuidance";

export function HomeScreen() {
  const navigation = useNavigation<NavigationProp<RootStackParamList>>();
  const profile = useUserStore((state) => state.profile);
  const user = useUserStore((state) => state.user);
  const welcomeMessage = useUserStore((state) => state.welcomeMessage);
  const setWelcomeMessage = useUserStore((state) => state.setWelcomeMessage);
  const books = useReadingStore((state) => state.books);
  const resumeList = useReadingStore((state) => state.resumeList);
  const loadResumeList = useReadingStore((state) => state.loadResumeList);
  const setFrontendCommand = useVoiceStore((state) => state.setFrontendCommand);
  const setLastAction = useVoiceStore((state) => state.setLastAction);
  const [isListening, setIsListening] = useState(false);
  const [awaitingCommand, setAwaitingCommand] = useState(false);
  const [manualCommand, setManualCommand] = useState("");
  const lang = normalizeFrontendLanguage(user?.language_preference || profile.language);
  const homeGuidance =
    lang === "english"
      ? `Hello ${user?.first_name || profile.name}. You can continue reading, scan a book, or open the library.`
      : `Bonjour ${user?.first_name || profile.name}. Tu peux continuer une lecture, scanner un livre ou ouvrir la bibliotheque.`;
  const resumedBook = resumeList[0] as any;
  const activeBook =
    resumedBook && resumedBook.book_title
      ? {
          id: resumedBook.book_id || "resume_last",
          title: resumedBook.book_title,
          author: "Lecture recente",
          coverUrl: resumedBook.cover_url || "https://picsum.photos/seed/rafiq-resume/300/440",
          progress: resumedBook.progress_percent || 0,
          currentChapter: resumedBook.chapter_num ? `Chapitre ${resumedBook.chapter_num}` : undefined,
          status: "reading" as const
        }
      : books.find((book) => book.status === "reading") ??
        books[0] ?? {
          id: "no_reading",
          title: lang === "english" ? "No reading yet" : "Aucune lecture",
          author: lang === "english" ? "Open the library to start" : "Ouvre la bibliotheque pour commencer",
          coverUrl: "",
          progress: 0,
          status: "reading" as const
        };
  const canOpenActiveBook = activeBook.id !== "no_reading";

  useContextGuidance({
    user,
    language: lang,
    screen: "HomeScreen",
    message: homeGuidance,
    contextKey: `home-${user?.id || "guest"}`
  });

  useEffect(() => {
    if (user?.id) {
      void loadResumeList(user.id);
    }

    if (welcomeMessage && user?.voice_enabled !== false) {
      Speech.speak(welcomeMessage, {
        language: getSpeechLocale(lang),
        rate: 0.9
      });
      setWelcomeMessage(null);
    }
  }, [lang, loadResumeList, setWelcomeMessage, user, welcomeMessage]);

  const handleFrontendCommand = useCallback((cmd: any) => executeFrontendCommand(cmd, navigation), [navigation]);

  async function sendToAgent(command: string) {
    if (!user) return;

    const result = await agentService.sendCommand(command, lang, user.id, "HomeScreen", undefined, user.disability_type);
    const actionName = result.action?.action || result.action || "UNKNOWN";
    const frontendCommand = result.action?.frontend_command || result.frontend_command;
    const vocalResponse = result.action?.vocal_response || result.vocal_response;

    setLastAction(actionName);
    setFrontendCommand(frontendCommand);

    const msg = getLocalizedText(vocalResponse, lang);
    if (msg) {
      Speech.speak(msg, {
        language: getSpeechLocale(lang),
        rate: 0.9
      });
    }

    setTimeout(() => handleFrontendCommand(frontendCommand), 1500);
  }

  async function handleVoiceCommand(transcript: string) {
    setIsListening(false);
    const isTriggered = ["rafiq", "رفيق"].some((word) => transcript.toLowerCase().includes(word.toLowerCase()));

    if (awaitingCommand && transcript) {
      setAwaitingCommand(false);
      await sendToAgent(transcript);
      return;
    }

    if (isTriggered) {
      const ack = lang === "english" ? "Yes, I am listening." : "Oui, je t'écoute.";
      Speech.speak(ack, {
        language: getSpeechLocale(lang),
        rate: 0.9
      });
      setAwaitingCommand(true);
      setTimeout(startListening, 1500);
    }
  }

  function startListening() {
    if (!isVoiceRecognitionAvailable) return;
    setIsListening(true);
    Voice.start(getSpeechLocale(lang)).catch(() => setIsListening(false));
  }

  useEffect(() => {
    Voice.onSpeechResults = (event) => {
      if (event.value?.[0]) void handleVoiceCommand(event.value[0]);
    };
    Voice.onSpeechError = () => setIsListening(false);
    return () => {
      void Voice.destroy();
    };
  }, [awaitingCommand, lang, user]);

  return (
    <Screen scroll contentStyle={styles.content}>
      <View style={styles.topBar}>
        <Pressable style={styles.iconButton} accessibilityRole="button" accessibilityLabel="Menu">
          <Menu color={colors.secondary} size={22} />
        </Pressable>
        <Pressable style={styles.iconButton} accessibilityRole="button" accessibilityLabel="Notifications">
          <Bell color={colors.secondary} size={22} />
        </Pressable>
      </View>

      <View style={styles.hero}>
        <View>
          <Text style={styles.title}>{lang === "english" ? `Welcome ${user?.first_name || profile.name}!` : `Bonjour ${user?.first_name || profile.name} !`}</Text>
          <Text style={styles.subtitle}>{lang === "english" ? "What would you like to do today?" : "Que veux-tu faire aujourd'hui ?"}</Text>
        </View>
        <AccessibilityBadge mode={profile.smartMode} />
      </View>

      <AppCard onPress={() => navigation.navigate("ScanBook")} style={styles.scanCard}>
        <View style={styles.scanIcon}>
          <Camera color={colors.ink} size={34} strokeWidth={2.2} />
        </View>
        <View style={styles.scanText}>
          <Text style={styles.scanTitle}>Scanner un livre</Text>
          <Text style={styles.scanSubtitle}>Pointe ta camera vers un livre</Text>
        </View>
      </AppCard>

      <View style={styles.grid}>
        <QuickCard title="Bibliotheque en ligne" icon={Library} onPress={() => navigation.navigate("MainTabs", { screen: "Library" })} />
        <QuickCard title="Mes lectures" icon={BookOpen} onPress={() => navigation.navigate("MainTabs", { screen: "MyReadings" })} />
        <QuickCard title="Poser une question" icon={HelpCircle} onPress={() => navigation.navigate("QA")} />
        <QuickCard title={isListening ? "Je t'ecoute..." : "Commandes vocales"} icon={Mic} onPress={startListening} />
      </View>

      {!isVoiceRecognitionAvailable ? (
        <View style={styles.manualBar}>
          <TextInput
            value={manualCommand}
            onChangeText={setManualCommand}
            placeholder="Commande manuelle..."
            placeholderTextColor={colors.mutedText}
            style={styles.manualInput}
          />
          <Pressable
            style={styles.manualButton}
            onPress={() => {
              const command = manualCommand.trim();
              if (!command) return;
              setManualCommand("");
              void sendToAgent(command);
            }}
            accessibilityRole="button"
          >
            <Text style={styles.manualButtonText}>OK</Text>
          </Pressable>
        </View>
      ) : null}

      <View style={styles.sectionHeader}>
        <Text style={styles.sectionTitle}>Derniere lecture</Text>
        <History color={colors.mutedText} size={18} />
      </View>

      <AppCard
        onPress={() => {
          if (canOpenActiveBook) {
            navigation.navigate("Reading", { bookId: activeBook.id, bookTitle: activeBook.title });
          } else {
            navigation.navigate("MainTabs", { screen: "Library" });
          }
        }}
        style={styles.player}
      >
        <BookCard book={activeBook} horizontal />
        <View style={styles.playerAction}>
          <Progress progress={activeBook.progress} />
          <View style={styles.playButton}>
            <Play color={colors.ink} size={22} fill={colors.ink} />
          </View>
        </View>
      </AppCard>
    </Screen>
  );
}

function QuickCard({ title, icon: Icon, onPress }: { title: string; icon: typeof Library; onPress: () => void }) {
  return (
    <AppCard onPress={onPress} style={styles.quickCard}>
      <Icon color={colors.secondary} size={28} strokeWidth={2.1} />
      <Text style={styles.quickText}>{title}</Text>
    </AppCard>
  );
}

const styles = StyleSheet.create({
  content: {
    paddingBottom: 96,
    gap: 18
  },
  topBar: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center"
  },
  iconButton: {
    width: 42,
    height: 42,
    borderRadius: 21,
    alignItems: "center",
    justifyContent: "center"
  },
  hero: {
    gap: 12
  },
  title: {
    color: colors.text,
    fontSize: 32,
    lineHeight: 38,
    fontWeight: "900"
  },
  subtitle: {
    color: colors.secondary,
    fontSize: 16,
    lineHeight: 23,
    fontWeight: "600"
  },
  scanCard: {
    minHeight: 128,
    backgroundColor: colors.primarySoft,
    borderColor: "#FFD16C",
    flexDirection: "row",
    alignItems: "center",
    padding: 20,
    gap: 16
  },
  scanIcon: {
    width: 64,
    height: 64,
    borderRadius: 22,
    backgroundColor: colors.background,
    alignItems: "center",
    justifyContent: "center"
  },
  scanText: {
    flex: 1,
    gap: 6
  },
  scanTitle: {
    color: colors.ink,
    fontSize: 20,
    fontWeight: "900"
  },
  scanSubtitle: {
    color: colors.secondary,
    fontSize: 14,
    lineHeight: 20,
    fontWeight: "700"
  },
  grid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 12
  },
  quickCard: {
    width: "48%",
    minHeight: 118,
    padding: 16,
    justifyContent: "space-between"
  },
  quickText: {
    color: colors.text,
    fontSize: 14,
    lineHeight: 19,
    fontWeight: "900"
  },
  manualBar: {
    minHeight: 58,
    borderRadius: 22,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 12,
    gap: 10
  },
  manualInput: {
    flex: 1,
    color: colors.text,
    fontSize: 15,
    fontWeight: "700"
  },
  manualButton: {
    width: 48,
    height: 42,
    borderRadius: 21,
    backgroundColor: colors.primary,
    alignItems: "center",
    justifyContent: "center"
  },
  manualButtonText: {
    color: colors.ink,
    fontSize: 13,
    fontWeight: "900"
  },
  sectionHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginTop: 2
  },
  sectionTitle: {
    color: colors.text,
    fontSize: 18,
    fontWeight: "900"
  },
  player: {
    padding: 0,
    overflow: "hidden"
  },
  playerAction: {
    paddingHorizontal: 14,
    paddingBottom: 14,
    flexDirection: "row",
    alignItems: "center",
    gap: 14
  },
  playButton: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: colors.primary,
    alignItems: "center",
    justifyContent: "center"
  }
});
