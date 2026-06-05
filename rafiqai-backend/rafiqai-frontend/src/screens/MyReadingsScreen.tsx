import { NavigationProp, useNavigation } from "@react-navigation/native";
import { MoreHorizontal } from "lucide-react-native";
import { useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";

import { BookCard, Progress } from "../components/BookCard";
import { Screen } from "../components/Screen";
import { colors } from "../constants/colors";
import { useReadingStore } from "../store/readingStore";
import { RootStackParamList } from "../types/navigation";

const tabs = ["En cours", "Termines", "Signets"] as const;

export function MyReadingsScreen() {
  const navigation = useNavigation<NavigationProp<RootStackParamList>>();
  const books = useReadingStore((state) => state.books);
  const setActiveBook = useReadingStore((state) => state.setActiveBook);
  const [tab, setTab] = useState<(typeof tabs)[number]>("En cours");

  const list = books.filter((book) => {
    if (tab === "Termines") return book.status === "finished";
    if (tab === "Signets") return book.status === "bookmarked";
    return book.status === "reading";
  });

  function openBook(bookId: string) {
    setActiveBook(bookId);
    navigation.navigate("Reading", { bookId });
  }

  return (
    <Screen scroll contentStyle={styles.content}>
      <Text style={styles.title}>Mes lectures</Text>
      <View style={styles.tabs}>
        {tabs.map((item) => (
          <Pressable key={item} onPress={() => setTab(item)} style={[styles.tab, tab === item && styles.tabActive]}>
            <Text style={[styles.tabText, tab === item && styles.tabTextActive]}>{item}</Text>
          </Pressable>
        ))}
      </View>

      <View style={styles.list}>
        {list.length === 0 ? (
          <View style={styles.empty}>
            <Text style={styles.emptyTitle}>Aucune lecture ici</Text>
            <Text style={styles.emptyText}>Les livres apparaitront des que Rafiq commencera a lire avec toi.</Text>
          </View>
        ) : (
          list.map((book) => (
            <Pressable key={book.id} onPress={() => openBook(book.id)} style={styles.item}>
              <BookCard book={book} horizontal />
              <View style={styles.itemFooter}>
                <Progress progress={book.progress} />
                <Text style={styles.percent}>{book.progress}%</Text>
                <MoreHorizontal color={colors.mutedText} size={22} />
              </View>
            </Pressable>
          ))
        )}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: {
    gap: 18,
    paddingBottom: 104
  },
  title: {
    color: colors.text,
    fontSize: 28,
    fontWeight: "900",
    paddingTop: 8
  },
  tabs: {
    flexDirection: "row",
    gap: 8
  },
  tab: {
    height: 40,
    paddingHorizontal: 16,
    borderRadius: 20,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: "center",
    justifyContent: "center"
  },
  tabActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary
  },
  tabText: {
    color: colors.secondary,
    fontSize: 13,
    fontWeight: "800"
  },
  tabTextActive: {
    color: colors.ink,
    fontWeight: "900"
  },
  list: {
    gap: 12
  },
  item: {
    borderRadius: 22,
    backgroundColor: colors.surface
  },
  itemFooter: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingHorizontal: 14,
    paddingBottom: 12
  },
  percent: {
    color: colors.secondary,
    fontSize: 12,
    fontWeight: "900"
  },
  empty: {
    minHeight: 180,
    borderRadius: 24,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    alignItems: "center",
    justifyContent: "center",
    padding: 24,
    gap: 8
  },
  emptyTitle: {
    color: colors.text,
    fontSize: 18,
    fontWeight: "900"
  },
  emptyText: {
    color: colors.mutedText,
    textAlign: "center",
    fontSize: 14,
    lineHeight: 21,
    fontWeight: "600"
  }
});
