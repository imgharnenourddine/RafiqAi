import { NativeStackScreenProps } from "@react-navigation/native-stack";
import { Info, Mic } from "lucide-react-native";
import { Pressable, StyleSheet, Text, View } from "react-native";

import { Screen } from "../components/Screen";
import { VoiceButton } from "../components/VoiceButton";
import { Waveform } from "../components/Waveform";
import { colors } from "../constants/colors";
import { RootStackParamList } from "../types/navigation";

type Props = NativeStackScreenProps<RootStackParamList, "VoiceCommands">;

const commands = [
  ["Rafiq, ouvre la bibliothèque", "Ouvre la bibliothèque"],
  ["Rafiq, scanne un livre", "Ouvre la camera"],
  ["Rafiq, continue la lecture", "Reprend la lecture"],
  ["Rafiq, pause", "Met la lecture en pause"],
  ["Rafiq, explique ce mot", "Explique le mot"],
  ["Rafiq, open library", "Open the library"],
  ["Rafiq, scan a book", "Open the scanner"],
  ["Rafiq, open profile", "Open your profile"]
];

export function VoiceCommandsScreen({ navigation }: Props) {
  return (
    <Screen scroll contentStyle={styles.content}>
      <View style={styles.header}>
        <Pressable style={styles.backButton} onPress={() => navigation.goBack()} accessibilityRole="button" accessibilityLabel="Retour">
          <Text style={styles.backText}>‹</Text>
        </Pressable>
        <Text style={styles.title}>Assistant vocal</Text>
        <Info color={colors.secondary} size={22} />
      </View>

      <View style={styles.hero}>
        <VoiceButton state="listening" size={112} />
        <Text style={styles.heroTitle}>Dis une commande...</Text>
        <Waveform active compact />
      </View>

      <Text style={styles.sectionTitle}>Exemples</Text>
      <View style={styles.list}>
        {commands.map(([command, action]) => (
          <View key={command} style={styles.commandRow}>
            <View style={styles.commandIcon}>
              <Mic color={colors.secondary} size={17} />
            </View>
            <Text style={styles.commandText}>{command}</Text>
            <Text style={styles.commandAction}>{action}</Text>
          </View>
        ))}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: {
    gap: 20,
    paddingBottom: 30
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
  hero: {
    alignItems: "center",
    paddingVertical: 24,
    gap: 10
  },
  heroTitle: {
    color: colors.secondary,
    fontSize: 17,
    fontWeight: "900"
  },
  sectionTitle: {
    color: colors.text,
    fontSize: 18,
    fontWeight: "900"
  },
  list: {
    gap: 10
  },
  commandRow: {
    minHeight: 68,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 18,
    paddingHorizontal: 12,
    flexDirection: "row",
    alignItems: "center",
    gap: 10
  },
  commandIcon: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: colors.primaryPale,
    alignItems: "center",
    justifyContent: "center"
  },
  commandText: {
    flex: 1,
    color: colors.text,
    fontSize: 13,
    lineHeight: 18,
    fontWeight: "900"
  },
  commandAction: {
    flex: 1,
    color: colors.mutedText,
    fontSize: 12,
    lineHeight: 17,
    fontWeight: "700"
  }
});
