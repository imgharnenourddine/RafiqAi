import { NativeStackScreenProps } from "@react-navigation/native-stack";
import { BookOpen, ChevronRight, Gauge, Languages, Moon, Pause, RotateCcw, RotateCw, Volume2 } from "lucide-react-native";
import { Image, Pressable, StyleSheet, Text, View } from "react-native";

import { AccessibilityBadge } from "../components/AccessibilityBadge";
import { AppCard } from "../components/AppCard";
import { Screen } from "../components/Screen";
import { VoiceButton } from "../components/VoiceButton";
import { colors } from "../constants/colors";
import { useReadingStore } from "../store/readingStore";
import { useUserStore } from "../store/userStore";
import { RootStackParamList } from "../types/navigation";

type Props = NativeStackScreenProps<RootStackParamList, "Reading">;

export function ReadingScreen({ route, navigation }: Props) {
  const profile = useUserStore((state) => state.profile);
  const books = useReadingStore((state) => state.books);
  const activeBookId = useReadingStore((state) => state.activeBookId);
  const book = books.find((item) => item.id === route.params?.bookId) ?? books.find((item) => item.id === activeBookId) ?? books[0];
  const modeLabel = profile.smartMode === "normal" ? "Normal" : profile.smartMode;

  return (
    <Screen scroll contentStyle={styles.content}>
      <View style={styles.header}>
        <Pressable style={styles.backButton} onPress={() => navigation.goBack()} accessibilityRole="button" accessibilityLabel="Retour">
          <Text style={styles.backText}>‹</Text>
        </Pressable>
        <Text style={styles.headerTitle}>Lecture en cours</Text>
        <BookOpen color={colors.secondary} size={22} />
      </View>

      <View style={styles.bookHeader}>
        <Image source={{ uri: book.coverUrl }} style={styles.cover} />
        <View style={styles.bookMeta}>
          <Text style={styles.title}>{book.title}</Text>
          <Text style={styles.author}>{book.author}</Text>
          <Text style={styles.chapter}>{book.currentChapter ?? "Chapitre actuel"}</Text>
          <View style={styles.progressRow}>
            <View style={styles.progressTrack}>
              <View style={[styles.progressFill, { width: `${book.progress}%` }]} />
            </View>
            <Text style={styles.progressText}>{book.progress}%</Text>
          </View>
        </View>
      </View>

      <View style={styles.controls}>
        <Pressable style={styles.skipButton} accessibilityRole="button" accessibilityLabel="Retour 10 secondes">
          <RotateCcw color={colors.secondary} size={28} />
          <Text style={styles.skipText}>10</Text>
        </Pressable>
        <Pressable style={styles.pauseButton} accessibilityRole="button" accessibilityLabel="Pause">
          <Pause color={colors.surface} size={36} fill={colors.surface} />
        </Pressable>
        <Pressable style={styles.skipButton} accessibilityRole="button" accessibilityLabel="Avancer 10 secondes">
          <RotateCw color={colors.secondary} size={28} />
          <Text style={styles.skipText}>10</Text>
        </Pressable>
      </View>

      <View style={styles.settings}>
        <SettingRow icon={Languages} label="Voix" value={profile.language === "darija" ? "Darija" : profile.language.toUpperCase()} />
        <SettingRow icon={Gauge} label="Vitesse" value={`${profile.speed.toFixed(2).replace(".00", "")}x`} />
        <SettingRow icon={Moon} label="Mode d'affichage" value={modeLabel} />
      </View>

      <AppCard style={styles.textCard}>
        <View style={styles.textHeader}>
          <Volume2 color={colors.primary} size={22} />
          <AccessibilityBadge mode={profile.smartMode} />
        </View>
        <Text style={styles.excerpt}>
          {route.params?.scannedText ??
            book.description ??
            "Rafiq lit le contenu du livre a voix haute. Tu peux changer la langue, ralentir la voix ou poser une question a tout moment."}
        </Text>
      </AppCard>

      <View style={styles.voiceFooter}>
        <VoiceButton state="idle" size={72} />
        <Text style={styles.voiceHint}>Dis: Rafiq, explique ce paragraphe</Text>
      </View>
    </Screen>
  );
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
