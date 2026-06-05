import { NativeStackScreenProps } from "@react-navigation/native-stack";
import * as Speech from "expo-speech";
import { Send, Volume2 } from "lucide-react-native";
import { useEffect, useMemo, useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";

import { Screen } from "../components/Screen";
import { colors } from "../constants/colors";
import { qaService } from "../services/qaService";
import { speakText } from "../services/ttsService";
import { Voice, isVoiceRecognitionAvailable } from "../services/voiceRecognition";
import { useReadingStore } from "../store/readingStore";
import { useUserStore } from "../store/userStore";
import { RootStackParamList } from "../types/navigation";
import { ChatMessage } from "../types/voice";
import { getSpeechLocale, normalizeFrontendLanguage } from "../utils/language";
import { useContextGuidance } from "../utils/useContextGuidance";

type Props = NativeStackScreenProps<RootStackParamList, "QA">;

export function QAScreen({ navigation, route }: Props) {
  const profile = useUserStore((state) => state.profile);
  const user = useUserStore((state) => state.user);
  const session = useReadingStore((state) => state.session);
  const lang = normalizeFrontendLanguage(user?.language_preference || profile.language);
  const initialMessages = useMemo<ChatMessage[]>(
    () => [
      {
        id: "a_initial",
        sender: "assistant",
        text: lang === "english" ? "Ask me a question about the book." : "Pose-moi une question sur le livre."
      }
    ],
    [lang]
  );
  const [messages, setMessages] = useState(initialMessages);
  const [draft, setDraft] = useState("");
  const [isListening, setIsListening] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");
  const bookContext =
    route.params?.chapterText ||
    session?.chapterText?.slice(0, 500) ||
    route.params?.context ||
    "";

  useContextGuidance({
    user,
    language: lang,
    screen: "QAScreen",
    message: lang === "english" ? "Ask me a question about the book." : "Pose-moi une question sur le livre.",
    contextKey: `qa-${route.params?.sessionId || session?.sessionId || "default"}`,
    currentBookId: session?.bookId || route.params?.bookId || null,
    currentBookTitle: session?.bookTitle || null,
    currentChapter: session?.chapterNum || null,
    currentPosition: session?.positionSeconds || 0
  });

  useEffect(() => {
    setMessages(initialMessages);
  }, [initialMessages]);

  async function askQuestion(question: string) {
    if (!question.trim()) return;
    setIsLoading(true);
    setError("");
    setMessages((current) => [...current, { id: `u_${Date.now()}`, sender: "user", text: question }]);

    try {
      const result = await qaService.askQuestion(question, bookContext, lang, user?.id, user?.disability_type || "none");
      const answer = result.answer || result.response || (lang === "english" ? "I do not have a clear answer yet." : "Je n'ai pas encore de réponse claire.");
      setMessages((current) => [...current, { id: `a_${Date.now()}`, sender: "assistant", text: answer }]);
      Speech.speak(answer, {
        language: getSpeechLocale(lang),
        rate: 0.85
      });
    } catch {
      setError(lang === "english" ? "The assistant is unavailable." : "L'assistant est indisponible.");
    } finally {
      setIsLoading(false);
    }
  }

  function send() {
    if (!draft.trim()) return;
    const question = draft.trim();
    setDraft("");
    void askQuestion(question);
  }

  function startListening() {
    if (!isVoiceRecognitionAvailable) return;
    setIsListening(true);
    Voice.start(getSpeechLocale(lang)).catch(() => setIsListening(false));
  }

  useEffect(() => {
    Voice.onSpeechResults = (event) => {
      if (event.value?.[0]) {
        setIsListening(false);
        void askQuestion(event.value[0]);
      }
    };
    Voice.onSpeechError = () => setIsListening(false);
    return () => {
      void Voice.destroy();
    };
  }, [lang, bookContext, user]);

  return (
    <Screen style={styles.screen}>
      <View style={styles.header}>
        <Pressable style={styles.backButton} onPress={() => navigation.goBack()} accessibilityRole="button" accessibilityLabel="Retour">
          <Text style={styles.backText}>‹</Text>
        </Pressable>
        <Text style={styles.title}>Question & Reponse</Text>
        <View style={styles.backButton} />
      </View>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.chat}>
        {messages.map((message) => {
          const assistant = message.sender === "assistant";
          return (
            <View key={message.id} style={[styles.bubble, assistant ? styles.assistantBubble : styles.userBubble]}>
              <Text style={[styles.messageText, assistant ? styles.assistantText : styles.userText]}>{message.text}</Text>
              {assistant ? (
                <Pressable style={styles.speaker} onPress={() => speakText(message.text, lang, profile.speed)} accessibilityRole="button" accessibilityLabel="Ecouter la reponse">
                  <Volume2 color={colors.secondary} size={18} />
                </Pressable>
              ) : null}
            </View>
          );
        })}
        {error ? <Text style={styles.errorText}>{error}</Text> : null}
      </ScrollView>

      <View style={styles.inputBar}>
        <View style={styles.micMini}>
          <Pressable onPress={startListening} accessibilityRole="button" accessibilityLabel="Question vocale">
            <Text style={styles.micText}>{isListening ? "..." : isLoading ? "..." : "M"}</Text>
          </Pressable>
        </View>
        <TextInput value={draft} onChangeText={setDraft} placeholder="Pose ta question..." placeholderTextColor={colors.mutedText} style={styles.input} />
        <Pressable style={styles.send} onPress={send} accessibilityRole="button" accessibilityLabel="Envoyer">
          <Send color={colors.ink} size={22} fill={colors.ink} />
        </Pressable>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  screen: { gap: 12 },
  header: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  backButton: { width: 42, height: 42, justifyContent: "center" },
  backText: { color: colors.secondary, fontSize: 34, lineHeight: 38 },
  title: { color: colors.text, fontSize: 16, fontWeight: "900" },
  chat: { paddingVertical: 10, gap: 12 },
  bubble: { maxWidth: "86%", borderRadius: 22, padding: 16, gap: 10 },
  assistantBubble: { alignSelf: "flex-start", backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border },
  userBubble: { alignSelf: "flex-end", backgroundColor: colors.primarySoft },
  messageText: { fontSize: 16, lineHeight: 24, fontWeight: "600" },
  assistantText: { color: colors.secondary },
  userText: { color: colors.ink },
  speaker: { alignSelf: "flex-end", width: 34, height: 34, borderRadius: 17, alignItems: "center", justifyContent: "center" },
  errorText: { color: colors.danger, fontSize: 13, fontWeight: "700" },
  inputBar: {
    minHeight: 64,
    borderRadius: 28,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    flexDirection: "row",
    alignItems: "center",
    paddingLeft: 10,
    paddingRight: 8,
    gap: 10
  },
  micMini: { width: 42, height: 42, borderRadius: 21, backgroundColor: colors.primaryPale, alignItems: "center", justifyContent: "center" },
  micText: { color: colors.primary, fontSize: 16, fontWeight: "900" },
  input: { flex: 1, color: colors.text, fontSize: 15, fontWeight: "700" },
  send: { width: 46, height: 46, borderRadius: 23, backgroundColor: colors.primary, alignItems: "center", justifyContent: "center" }
});
