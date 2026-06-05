import { NavigationProp, useNavigation, useRoute } from "@react-navigation/native";
import { StatusBar } from "expo-status-bar";
import * as Speech from "expo-speech";
import { HelpCircle, Library, ScanLine } from "lucide-react-native";
import { useEffect, useState } from "react";
import { StyleSheet, Text, TextInput, View } from "react-native";

import { AppButton } from "../components/AppButton";
import { Mascot } from "../components/Mascot";
import { Screen } from "../components/Screen";
import { VoiceButton } from "../components/VoiceButton";
import { Waveform } from "../components/Waveform";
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

export function VoiceAssistantScreen() {
  const navigation = useNavigation<NavigationProp<RootStackParamList>>();
  const route = useRoute<any>();
  const voiceState = useVoiceStore((state) => state.state);
  const setVoiceState = useVoiceStore((state) => state.setState);
  const user = useUserStore((state) => state.user);
  const session = useReadingStore((state) => state.session);
  const [isListening, setIsListening] = useState(false);
  const [lastCommand, setLastCommand] = useState("");
  const [lastResponse, setLastResponse] = useState("");
  const [manualCommand, setManualCommand] = useState("");
  const [error, setError] = useState("");
  const lang = normalizeFrontendLanguage(user?.language_preference);

  useContextGuidance({
    user,
    language: lang,
    screen: "VoiceAssistantScreen",
    message: lang === "english" ? "I am ready. Tell me what you want to do." : "Je suis pret. Dis-moi ce que tu veux faire.",
    contextKey: "voice-assistant",
    currentBookId: session?.bookId || null,
    currentBookTitle: session?.bookTitle || null,
    currentChapter: session?.chapterNum || null,
    currentPosition: session?.positionSeconds || 0,
    isReading: Boolean(session),
    isSpeaking: voiceState === "speaking"
  });

  async function handleCommand(transcript: string) {
    if (!user) return;

    setIsListening(false);
    setVoiceState("processing");
    setLastCommand(transcript);
    setError("");

    try {
      const result = await agentService.sendCommand(
        transcript,
        lang,
        user.id,
        route.name || "VoiceAssistantScreen",
        session?.bookId,
        user.disability_type,
        session?.chapterNum,
        session?.positionSeconds
      );
      const frontendCommand = result.action?.frontend_command || result.frontend_command;
      const vocalResponse = result.action?.vocal_response || result.vocal_response;
      const msg = getLocalizedText(vocalResponse, lang);

      setLastResponse(msg);
      setVoiceState("speaking");

      if (msg) {
        Speech.speak(msg, {
          language: getSpeechLocale(lang),
          rate: 0.9
        });
      }

      if (frontendCommand) {
        setTimeout(() => executeFrontendCommand(frontendCommand, navigation, { bookId: session?.bookId, bookTitle: session?.bookTitle, chapterText: session?.chapterText }), 1500);
      }
    } catch {
      setError(lang === "english" ? "Command service unavailable." : "Le service de commande est indisponible.");
    } finally {
      setTimeout(() => setVoiceState("idle"), 2200);
    }
  }

  function startListening() {
    if (!isVoiceRecognitionAvailable) return;
    setIsListening(true);
    setVoiceState("listening");
    Voice.start(getSpeechLocale(lang)).catch(() => {
      setIsListening(false);
      setVoiceState("idle");
    });
  }

  useEffect(() => {
    Voice.onSpeechResults = (event) => {
      if (event.value?.[0]) void handleCommand(event.value[0]);
    };
    Voice.onSpeechError = () => {
      setIsListening(false);
      setVoiceState("idle");
    };
    return () => {
      void Voice.destroy();
    };
  }, [user, session, lang]);

  return (
    <Screen dark style={styles.screen}>
      <StatusBar style="light" />
      <View style={styles.header}>
        <Text style={styles.greeting}>{lang === "english" ? "Hello!" : "Bonjour !"}</Text>
        <Text style={styles.subtitle}>{lang === "english" ? "How can I help?" : "Comment puis-je t'aider ?"}</Text>
      </View>

      <View style={styles.center}>
        <Mascot size={202} animated dark />
        <Text style={styles.listening}>{error || lastResponse || lastCommand || "Je t'ecoute..."}</Text>
        <Waveform active={isListening || voiceState !== "idle"} dark />
      </View>

      <View style={styles.commands}>
        <AppButton title="Scanner" icon={ScanLine} onPress={() => navigation.navigate("ScanBook")} />
        <AppButton title="Bibliotheque" icon={Library} variant="ghost" onPress={() => navigation.navigate("MainTabs", { screen: "Library" })} />
        <AppButton title="Aide" icon={HelpCircle} variant="ghost" onPress={() => navigation.navigate("VoiceCommands")} />
      </View>

      {!isVoiceRecognitionAvailable ? (
        <View style={styles.manualBar}>
          <TextInput value={manualCommand} onChangeText={setManualCommand} placeholder="Commande manuelle..." placeholderTextColor="#CBD5E1" style={styles.manualInput} />
          <AppButton
            title="OK"
            onPress={() => {
              const command = manualCommand.trim();
              if (!command) return;
              setManualCommand("");
              void handleCommand(command);
            }}
          />
        </View>
      ) : null}

      <View style={styles.voiceWrap}>
        <VoiceButton state={isListening ? "listening" : voiceState} onPress={startListening} dark />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  screen: { justifyContent: "space-between" },
  header: { alignItems: "center", paddingTop: 30, gap: 8 },
  greeting: { color: colors.surface, fontSize: 32, fontWeight: "900" },
  subtitle: { color: "#CBD5E1", fontSize: 16, fontWeight: "600" },
  center: { alignItems: "center", gap: 16 },
  listening: { color: colors.surface, fontSize: 17, fontWeight: "800" },
  commands: { flexDirection: "row", gap: 10 },
  manualBar: { gap: 10 },
  manualInput: {
    minHeight: 52,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.18)",
    color: colors.surface,
    paddingHorizontal: 14,
    fontSize: 15,
    fontWeight: "700"
  },
  voiceWrap: { alignItems: "center", marginBottom: -6 }
});
