import { NativeStackScreenProps } from "@react-navigation/native-stack";
import * as Speech from "expo-speech";
import { BookOpen, ChevronRight, Gauge, Languages, Moon, Pause, Play, RotateCcw, RotateCw, Volume2 } from "lucide-react-native";
import { useEffect, useRef, useState } from "react";
import { Image, Platform, Pressable, StyleSheet, Text, View } from "react-native";

import { AccessibilityBadge } from "../components/AccessibilityBadge";
import { AppCard } from "../components/AppCard";
import { Screen } from "../components/Screen";
import { VoiceButton } from "../components/VoiceButton";
import { colors } from "../constants/colors";
import { bookService, normalizeBookFromBackend } from "../services/bookService";
import { qaService } from "../services/qaService";
import { Voice } from "../services/voiceRecognition";
import { useReadingStore } from "../store/readingStore";
import { useUserStore } from "../store/userStore";
import { RootStackParamList } from "../types/navigation";
import { executeFrontendCommand } from "../utils/executeFrontendCommand";
import { getSpeechLocale, normalizeFrontendLanguage } from "../utils/language";
import { useContextGuidance } from "../utils/useContextGuidance";

type Props = NativeStackScreenProps<RootStackParamList, "Reading">;

export function ReadingScreen({ route, navigation }: Props) {
  const profile = useUserStore((state) => state.profile);
  const user = useUserStore((state) => state.user);
  const books = useReadingStore((state) => state.books);
  const activeBookId = useReadingStore((state) => state.activeBookId);
  const session = useReadingStore((state) => state.session);
  const isReadingLoading = useReadingStore((state) => state.isLoading);
  const startReading = useReadingStore((state) => state.startReading);
  const updateProgress = useReadingStore((state) => state.updateProgress);
  const setPlaying = useReadingStore((state) => state.setPlaying);
  const setSpeed = useReadingStore((state) => state.setSpeed);
  const setChapterText = useReadingStore((state) => state.setChapterText);
  const stopSession = useReadingStore((state) => state.stopSession);
  const progressTimer = useRef<ReturnType<typeof setInterval> | null>(null);
  const [speechMessage, setSpeechMessage] = useState("");
  const [bookDetail, setBookDetail] = useState<any | null>(null);
  const params = route.params as any;
  const {
    bookId,
    bookTitle,
    author,
    coverUrl,
    progress = 0,
    source = "open_library",
    chapter = 1,
    autoStartReading = false
  } = params || {};
  const book =
    books.find((item) => item.id === bookId) ??
    books.find((item) => item.id === activeBookId) ??
    ({ title: "", author: "", coverUrl: undefined } as any);
  const isPlaying = Boolean(session?.isPlaying);
  const chapterText = session?.chapterText || "";
  const displayTitle = bookTitle || session?.bookTitle || book.title || bookDetail?.title || "";
  const displayAuthor = author || session?.author || book.author || bookDetail?.author || "";
  const displayCover = coverUrl || session?.coverUrl || book.coverUrl || bookDetail?.coverUrl || "";
  const displayChapter = session?.chapterNum
    ? `Chapitre ${session.chapterNum}`
    : book.currentChapter ?? `Chapitre ${chapter}`;
  const estimatedDuration = Math.max(60, Math.round((chapterText || "").length / 12));
  const duration = session?.totalDuration || estimatedDuration;
  const displayProgress = session?.positionSeconds
    ? Math.min(100, Math.round((session.positionSeconds / Math.max(1, duration)) * 100))
    : progress || 0;
  const excerpt = isReadingLoading
    ? "Chargement du contenu du livre..."
    : cleanDisplayText(chapterText) ||
      route.params?.scannedText ||
      "Ce livre est disponible dans la bibliotheque, mais le texte complet lisible n'est pas disponible pour le moment.";
  const modeLabel = profile.smartMode === "normal" ? "Normal" : profile.smartMode;
  const lang = normalizeFrontendLanguage(user?.language_preference || profile.language);

  useContextGuidance({
    user,
    language: lang,
    screen: "ReadingScreen",
    message:
      lang === "english"
        ? `You are on ${displayTitle || "this book"}. Press Play to start reading.`
        : `Tu es sur ${displayTitle || "ce livre"}. Appuie sur Play pour commencer la lecture.`,
    contextKey: `reading-${bookId || displayTitle || "book"}`,
    currentBookId: bookId,
    currentBookTitle: displayTitle,
    currentChapter: session?.chapterNum || chapter,
    currentPosition: session?.positionSeconds || 0,
    isReading: Boolean(session),
    isSpeaking: isPlaying
  });

  useEffect(() => {
    if (bookId && user && !route.params?.scannedText) {
      void initReading();
    } else if (route.params?.scannedText) {
      setChapterText(route.params.scannedText);
      if (autoStartReading) {
        setTimeout(startSpeaking, 300);
      }
    }
  }, [bookId, source, user, autoStartReading]);

  useEffect(() => {
    if (!bookId || displayTitle) return;
    void loadBookDetail();
  }, [bookId, displayTitle]);

  async function initReading() {
    await startReading(user!.id, bookId, bookTitle || book.title, lang, chapter, source, {
      author: displayAuthor,
      coverUrl: displayCover
    });
    if (params?.position && params.position > 0) {
      await updateProgress(params.position);
    }
    if (autoStartReading) {
      setTimeout(startSpeaking, 1000);
    }
  }

  async function loadBookDetail() {
    try {
      const data = await bookService.getBook(bookId, source);
      setBookDetail(normalizeBookFromBackend(data));
    } catch {
      setBookDetail(null);
    }
  }

  function clearProgressTimer() {
    if (progressTimer.current) {
      clearInterval(progressTimer.current);
      progressTimer.current = null;
    }
  }

  function startSpeaking() {
    if (isReadingLoading) return;
    const currentSession = useReadingStore.getState().session;
    const text = cleanDisplayText(currentSession?.chapterText) || excerpt;
    if (!text) return;

    setPlaying(true);
    setSpeechMessage("");
    speakText(text, currentSession?.speed || session?.speed || 1);

    clearProgressTimer();
    progressTimer.current = setInterval(async () => {
      const isSpeaking = await Speech.isSpeakingAsync();
      const latest = useReadingStore.getState().session;
      if (isSpeaking && latest?.positionSeconds !== undefined) {
        await updateProgress(latest.positionSeconds + 30);
      }
    }, 30000);
  }

  function pauseSpeaking() {
    stopBrowserSpeech();
    (Speech as any).pause?.();
    Speech.stop();
    setPlaying(false);
  }

  function resumeSpeaking() {
    (Speech as any).resume?.();
    startSpeaking();
  }

  function speakText(text: string, rate: number) {
    const readableText = text.slice(0, 1200);

    if (Platform.OS === "web") {
      const browserWindow = typeof window !== "undefined" ? (window as any) : null;
      if (browserWindow?.speechSynthesis && browserWindow?.SpeechSynthesisUtterance) {
        browserWindow.speechSynthesis.cancel();
        const utterance = new browserWindow.SpeechSynthesisUtterance(readableText);
        utterance.lang = getSpeechLocale(lang);
        utterance.rate = Math.max(0.5, Math.min(1.5, rate));
        const voices = browserWindow.speechSynthesis.getVoices?.() || [];
        const matchingVoice = voices.find((voice: any) => String(voice.lang || "").toLowerCase().startsWith(lang === "english" ? "en" : "fr"));
        if (matchingVoice) {
          utterance.voice = matchingVoice;
        }
        utterance.onend = () => setPlaying(false);
        utterance.onerror = () => {
          Speech.speak(readableText, {
            language: getSpeechLocale(lang),
            rate,
            onDone: () => setPlaying(false),
            onStopped: () => setPlaying(false),
            onError: () => {
              setPlaying(false);
              setSpeechMessage("La voix du navigateur n'est pas disponible. Le texte reste affiche pour la demo.");
            }
          });
        };
        setTimeout(() => browserWindow.speechSynthesis.speak(utterance), 50);
        return;
      }

      setPlaying(false);
      setSpeechMessage("La voix n'est pas disponible dans ce navigateur.");
      return;
    }

    Speech.stop();
    Speech.speak(readableText, {
      language: getSpeechLocale(lang),
      rate,
      onDone: () => setPlaying(false),
      onStopped: () => setPlaying(false),
      onError: () => {
        setPlaying(false);
        setSpeechMessage("La lecture audio n'a pas demarre.");
      }
    });
  }

  async function handleReadingCommand(transcript: string) {
    const currentSession = useReadingStore.getState().session;
    if (!currentSession?.sessionId || !user) return;

    const result = await qaService.sendVoiceCommand(transcript, lang, currentSession.sessionId);
    const frontendCommand = result.frontend_command || result.action?.frontend_command;
    if (frontendCommand && executeFrontendCommand(frontendCommand, navigation, { bookId: currentSession.bookId, bookTitle: currentSession.bookTitle, chapterText: currentSession.chapterText })) {
      return;
    }
    const action = String(result.action || result.intent || "").toLowerCase();

    switch (action) {
      case "pause":
      case "pause_reading":
        pauseSpeaking();
        break;
      case "resume":
      case "resume_reading":
        resumeSpeaking();
        break;
      case "stop":
      case "stop_reading":
        Speech.stop();
        setPlaying(false);
        clearProgressTimer();
        stopSession();
        navigation.goBack();
        break;
      case "speed_up": {
        const newSpeed = (currentSession.speed || 1) + 0.25;
        setSpeed(newSpeed);
        Speech.stop();
        Speech.speak(currentSession.chapterText, {
          language: getSpeechLocale(lang),
          rate: newSpeed
        });
        break;
      }
      case "slow_down": {
        const newSpeed = Math.max(0.5, (currentSession.speed || 1) - 0.25);
        setSpeed(newSpeed);
        Speech.stop();
        Speech.speak(currentSession.chapterText, {
          language: getSpeechLocale(lang),
          rate: newSpeed
        });
        break;
      }
      case "question":
      case "qa_question":
      case "answer_question": {
        const questionText = result.parameters?.question_text || result.extracted_text || transcript;
        const qaResult = await qaService.askQuestion(
          questionText,
          currentSession.chapterText.slice(0, 500),
          lang,
          user.id,
          user.disability_type
        );
        Speech.stop();
        Speech.speak(qaResult.answer || qaResult.response || "", {
          language: getSpeechLocale(lang),
          rate: 0.85
        });
        setTimeout(startSpeaking, 5000);
        break;
      }
      default:
        break;
    }
  }

  useEffect(() => {
    Voice.onSpeechResults = (event) => {
      if (event.value?.[0]) void handleReadingCommand(event.value[0]);
    };
    return () => {
      clearProgressTimer();
      void Voice.destroy();
      Speech.stop();
    };
  }, [session, user, lang]);

  return (
    <Screen scroll contentStyle={styles.content}>
      <View style={styles.header}>
        <Pressable style={styles.backButton} onPress={() => navigation.goBack()} accessibilityRole="button" accessibilityLabel="Retour">
          <Text style={styles.backText}>‹</Text>
        </Pressable>
        <Text style={styles.headerTitle}>{isPlaying ? "Lecture en cours" : "Lecture prete"}</Text>
        <BookOpen color={colors.secondary} size={22} />
      </View>

      <View style={styles.bookHeader}>
        {displayCover ? <Image source={{ uri: displayCover }} style={styles.cover} /> : <View style={styles.cover} />}
        <View style={styles.bookMeta}>
          <Text style={styles.title}>{displayTitle}</Text>
          <Text style={styles.author}>{displayAuthor}</Text>
          <Text style={styles.chapter}>{displayChapter}</Text>
          <View style={styles.progressRow}>
            <View style={styles.progressTrack}>
              <View style={[styles.progressFill, { width: `${displayProgress}%` }]} />
            </View>
            <Text style={styles.progressText}>{displayProgress}%</Text>
          </View>
        </View>
      </View>

      <AppCard style={styles.textCard}>
        <View style={styles.textHeader}>
          <Volume2 color={colors.primary} size={22} />
          <AccessibilityBadge mode={profile.smartMode} />
        </View>
        <Text style={styles.excerpt}>{excerpt}</Text>
        {speechMessage ? <Text style={styles.speechMessage}>{speechMessage}</Text> : null}
      </AppCard>

      <View style={styles.controls}>
        <Pressable style={styles.skipButton} accessibilityRole="button" accessibilityLabel="Retour 10 secondes">
          <RotateCcw color={colors.secondary} size={28} />
          <Text style={styles.skipText}>10</Text>
        </Pressable>
        <Pressable
          style={[styles.pauseButton, isReadingLoading && styles.pauseButtonDisabled]}
          onPress={isPlaying ? pauseSpeaking : startSpeaking}
          accessibilityRole="button"
          accessibilityLabel={isPlaying ? "Pause" : "Lancer la lecture"}
          disabled={isReadingLoading}
        >
          {isPlaying ? (
            <Pause color={colors.surface} size={36} fill={colors.surface} />
          ) : (
            <Play color={colors.surface} size={36} fill={colors.surface} />
          )}
        </Pressable>
        <Pressable style={styles.skipButton} accessibilityRole="button" accessibilityLabel="Avancer 10 secondes">
          <RotateCw color={colors.secondary} size={28} />
          <Text style={styles.skipText}>10</Text>
        </Pressable>
      </View>

      <View style={styles.settings}>
        <SettingRow icon={Languages} label="Voix" value={profile.language.toUpperCase()} />
        <SettingRow icon={Gauge} label="Vitesse" value={`${(session?.speed || profile.speed).toFixed(2).replace(".00", "")}x`} />
        <SettingRow icon={Moon} label="Mode d'affichage" value={modeLabel} />
      </View>

      <View style={styles.voiceFooter}>
        <VoiceButton state={isPlaying ? "speaking" : "idle"} onPress={isPlaying ? pauseSpeaking : startSpeaking} size={72} />
        <Text style={styles.voiceHint}>{isReadingLoading ? "Chargement du chapitre..." : "Clique pour lancer la lecture"}</Text>
      </View>
    </Screen>
  );
}

function stopBrowserSpeech() {
  if (Platform.OS === "web" && typeof window !== "undefined" && "speechSynthesis" in window) {
    window.speechSynthesis.cancel();
  }
}

function cleanDisplayText(value?: string) {
  if (!value) return "";
  return value.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
}

function SettingRow({ icon: Icon, label, value }: { icon: typeof Languages; label: string; value: string }) {
  return (
    <AppCard style={styles.settingRow} elevated={false}>
      <Icon color={colors.secondary} size={19} />
      <Text style={styles.settingLabel}>{label}</Text>
      <Text style={styles.settingValue}>{value}</Text>
      <ChevronRight color={colors.mutedText} size={18} />
    </AppCard>
  );
}

const styles = StyleSheet.create({
  content: {
    gap: 22,
    paddingBottom: 36
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between"
  },
  backButton: {
    width: 42,
    height: 42,
    alignItems: "center",
    justifyContent: "center"
  },
  backText: {
    color: colors.secondary,
    fontSize: 34,
    lineHeight: 38
  },
  headerTitle: {
    color: colors.text,
    fontSize: 16,
    fontWeight: "900"
  },
  bookHeader: {
    flexDirection: "row",
    gap: 18,
    alignItems: "center"
  },
  cover: {
    width: 112,
    height: 156,
    borderRadius: 14,
    backgroundColor: colors.primaryPale
  },
  bookMeta: {
    flex: 1,
    gap: 8
  },
  title: {
    color: colors.text,
    fontSize: 24,
    lineHeight: 30,
    fontWeight: "900"
  },
  author: {
    color: colors.mutedText,
    fontSize: 15,
    fontWeight: "700"
  },
  chapter: {
    color: colors.secondary,
    fontSize: 15,
    fontWeight: "800"
  },
  progressRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10
  },
  progressTrack: {
    flex: 1,
    height: 7,
    borderRadius: 99,
    backgroundColor: "#E8E3D8",
    overflow: "hidden"
  },
  progressFill: {
    height: "100%",
    backgroundColor: colors.primary
  },
  progressText: {
    color: colors.secondary,
    fontSize: 12,
    fontWeight: "900"
  },
  controls: {
    borderTopWidth: 1,
    borderBottomWidth: 1,
    borderColor: colors.creamLine,
    paddingVertical: 22,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-evenly"
  },
  skipButton: {
    width: 64,
    height: 64,
    borderRadius: 32,
    alignItems: "center",
    justifyContent: "center"
  },
  skipText: {
    position: "absolute",
    color: colors.secondary,
    fontSize: 10,
    fontWeight: "900"
  },
  pauseButton: {
    width: 92,
    height: 92,
    borderRadius: 46,
    backgroundColor: colors.secondary,
    alignItems: "center",
    justifyContent: "center"
  },
  pauseButtonDisabled: {
    opacity: 0.55
  },
  settings: {
    gap: 10
  },
  settingRow: {
    minHeight: 62,
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 16,
    gap: 10
  },
  settingLabel: {
    flex: 1,
    color: colors.text,
    fontSize: 15,
    fontWeight: "800"
  },
  settingValue: {
    color: colors.secondary,
    fontSize: 14,
    fontWeight: "900"
  },
  textCard: {
    padding: 18,
    gap: 14
  },
  textHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between"
  },
  excerpt: {
    color: colors.secondary,
    fontSize: 17,
    lineHeight: 27,
    fontWeight: "600"
  },
  speechMessage: {
    color: colors.danger,
    fontSize: 13,
    lineHeight: 19,
    fontWeight: "700"
  },
  voiceFooter: {
    alignItems: "center",
    gap: 4
  },
  voiceHint: {
    color: colors.mutedText,
    fontSize: 13,
    fontWeight: "700"
  }
});
