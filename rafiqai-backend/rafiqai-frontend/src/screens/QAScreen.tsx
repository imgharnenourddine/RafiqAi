import { NativeStackScreenProps } from "@react-navigation/native-stack";
import { Send, Volume2 } from "lucide-react-native";
import { useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";

import { Screen } from "../components/Screen";
import { colors } from "../constants/colors";
import { speakText } from "../services/ttsService";
import { useUserStore } from "../store/userStore";
import { ChatMessage } from "../types/voice";
import { RootStackParamList } from "../types/navigation";

type Props = NativeStackScreenProps<RootStackParamList, "QA">;

const initialMessages: ChatMessage[] = [
  {
    id: "a1",
    sender: "assistant",
    text: "Ce chapitre parle du voyage du personnage principal a travers le desert, ou il apprend une lecon importante sur la vie et ses reves."
  },
  {
    id: "u1",
    sender: "user",
    text: "Pourquoi le heros a quitte sa maison ?"
  },
  {
    id: "a2",
    sender: "assistant",
    text: "Il a quitte sa maison pour suivre son reve et decouvrir sa legende personnelle."
  }
];

export function QAScreen({ navigation }: Props) {
  const profile = useUserStore((state) => state.profile);
  const [messages, setMessages] = useState(initialMessages);
  const [draft, setDraft] = useState("");

  function send() {
    if (!draft.trim()) return;
    const question = draft.trim();
    setDraft("");
    setMessages((current) => [
      ...current,
      { id: `u_${Date.now()}`, sender: "user", text: question },
      {
        id: `a_${Date.now()}`,
        sender: "assistant",
        text: "Je resume simplement: le passage decrit une action importante, puis explique ce que le personnage apprend de cette experience."
      }
    ]);
  }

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
                <Pressable
                  style={styles.speaker}
                  onPress={() => speakText(message.text, profile.language, profile.speed)}
                  accessibilityRole="button"
                  accessibilityLabel="Ecouter la reponse"
                >
                  <Volume2 color={colors.secondary} size={18} />
                </Pressable>
              ) : null}
            </View>
          );
        })}
      </ScrollView>

      <View style={styles.inputBar}>
        <View style={styles.micMini}>
          <Text style={styles.micText}>M</Text>
        </View>
        <TextInput
          value={draft}
          onChangeText={setDraft}
          placeholder="Pose ta question..."
          placeholderTextColor={colors.mutedText}
          style={styles.input}
        />
        <Pressable style={styles.send} onPress={send} accessibilityRole="button" accessibilityLabel="Envoyer">
          <Send color={colors.ink} size={22} fill={colors.ink} />
        </Pressable>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  screen: {
    gap: 12
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between"
  },
  backButton: {
    width: 42,
    height: 42,
    justifyContent: "center"
  },
  backText: {
    color: colors.secondary,
    fontSize: 34,
    lineHeight: 38
  },
  title: {
    color: colors.text,
    fontSize: 16,
    fontWeight: "900"
  },
  chat: {
    paddingVertical: 10,
    gap: 12
  },
  bubble: {
    maxWidth: "86%",
    borderRadius: 22,
    padding: 16,
    gap: 10
  },
  assistantBubble: {
    alignSelf: "flex-start",
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border
  },
  userBubble: {
    alignSelf: "flex-end",
    backgroundColor: colors.primarySoft
  },
  messageText: {
    fontSize: 16,
    lineHeight: 24,
    fontWeight: "600"
  },
  assistantText: {
    color: colors.secondary
  },
  userText: {
    color: colors.ink
  },
  speaker: {
    alignSelf: "flex-end",
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: "center",
    justifyContent: "center"
  },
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
  micMini: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: colors.primaryPale,
    alignItems: "center",
    justifyContent: "center"
  },
  micText: {
    color: colors.primary,
    fontSize: 16,
    fontWeight: "900"
  },
  input: {
    flex: 1,
    color: colors.text,
    fontSize: 15,
    fontWeight: "700"
  },
  send: {
    width: 46,
    height: 46,
    borderRadius: 23,
    backgroundColor: colors.primary,
    alignItems: "center",
    justifyContent: "center"
  }
});
