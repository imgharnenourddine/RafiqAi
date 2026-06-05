import { NavigationProp, useNavigation } from "@react-navigation/native";
import { Bell, BookOpen, Camera, HelpCircle, History, Library, Menu, Mic, Play } from "lucide-react-native";
import { Pressable, StyleSheet, Text, View } from "react-native";

import { AccessibilityBadge } from "../components/AccessibilityBadge";
import { AppCard } from "../components/AppCard";
import { BookCard, Progress } from "../components/BookCard";
import { Screen } from "../components/Screen";
import { colors } from "../constants/colors";
import { RootStackParamList } from "../types/navigation";
import { useReadingStore } from "../store/readingStore";
import { useUserStore } from "../store/userStore";

export function HomeScreen() {
  const navigation = useNavigation<NavigationProp<RootStackParamList>>();
  const profile = useUserStore((state) => state.profile);
  const books = useReadingStore((state) => state.books);
  const activeBook = books.find((book) => book.status === "reading") ?? books[0];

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
          <Text style={styles.title}>Salam !</Text>
          <Text style={styles.subtitle}>Que veux-tu faire aujourd'hui ?</Text>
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
        <QuickCard title="Commandes vocales" icon={Mic} onPress={() => navigation.navigate("VoiceCommands")} />
      </View>

      <View style={styles.sectionHeader}>
        <Text style={styles.sectionTitle}>Derniere lecture</Text>
        <History color={colors.mutedText} size={18} />
      </View>

      <AppCard onPress={() => navigation.navigate("Reading", { bookId: activeBook.id })} style={styles.player}>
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
