import { useNavigation } from "@react-navigation/native";
import { MoreHorizontal } from "lucide-react-native";
import { useEffect, useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";

import { BookCard, Progress } from "../components/BookCard";
import { Screen } from "../components/Screen";
import { colors } from "../constants/colors";
import { useReadingStore } from "../store/readingStore";
import { useUserStore } from "../store/userStore";
import { useContextGuidance } from "../utils/useContextGuidance";
import { normalizeFrontendLanguage } from "../utils/language";

const tabs = ["En cours", "Termines", "Signets"] as const;
const FALLBACK_COVER = "https://picsum.photos/seed/rafiq-reading/300/440";

export function MyReadingsScreen() {
  const navigation = useNavigation<any>();
  const user = useUserStore((state) => state.user);
  const books = useReadingStore((state) => state.books);
  const resumeList = useReadingStore((state) => state.resumeList);
  const loadResumeList = useReadingStore((state) => state.loadResumeList);
  const setActiveBook = useReadingStore((state) => state.setActiveBook);
  const [tab, setTab] = useState<(typeof tabs)[number]>("En cours");
  const lang = normalizeFrontendLanguage(user?.language_preference);

  useContextGuidance({
    user,
    language: lang,
    screen: "MyReadingsScreen",
    message:
      lang === "english"
        ? "You are in your readings. You can resume a saved book."
        : "Tu es dans mes lectures. Tu peux reprendre un livre sauvegarde.",
    contextKey: "my-readings"
  });

  useEffect(() => {
    if (user?.id) void loadResumeList(user.id);
  }, [loadResumeList, user]);

  const list = books.filter((book) => {
    if (tab === "Termines") return book.status === "finished";
    if (tab === "Signets") return book.status === "bookmarked";
    return book.status === "reading";
  });
  const displayList =
    tab === "En cours" && resumeList.length
      ? dedupeResumeList(resumeList).map((item: any) => {
          const coverUrl = resolveCover(item, books) || "";
          const progress = typeof item.progress_percent === "number" ? item.progress_percent : 0;
          const showSavedPosition = progress === 0 && (item.position_seconds || 0) > 0;
          return {
            id: item.book_id || item.book_title,
            title: item.book_title,
            author: item.author || `Chapitre ${item.chapter_num || 1}`,
            coverUrl,
            progress,
            progressLabel: showSavedPosition ? "Position sauvegardee" : `${Math.round(progress)}%`,
            currentChapter: item.chapter_num ? `Chapitre ${item.chapter_num}` : undefined,
            status: "reading" as const,
            resumePayload: item
          };
        })
      : list;

  function openBook(item: any) {
    const resume = item.resumePayload || item;
    const bookId = resume.book_id || item.id;
    if (!bookId || bookId === resume.book_title) return;
    setActiveBook(bookId);
    navigation.navigate("Reading", {
      bookId,
      bookTitle: resume.book_title || item.title,
      author: resume.author || item.author,
      coverUrl: resolveCover(resume, books) || item.coverUrl || "",
      chapter: resume.chapter_num || 1,
      position: resume.position_seconds || 0,
      source: resume.source || undefined,
      progress: resume.progress_percent || 0
    });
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
        {displayList.length === 0 ? (
          <View style={styles.empty}>
            <Text style={styles.emptyTitle}>Aucune lecture ici</Text>
            <Text style={styles.emptyText}>Les livres apparaitront des que Rafiq commencera a lire avec toi.</Text>
          </View>
        ) : (
          displayList.map((book) => (
            <Pressable key={book.id} onPress={() => openBook(book)} style={styles.item}>
              <BookCard book={book} horizontal />
              <View style={styles.itemFooter}>
                <Progress progress={book.progress} />
                <Text style={styles.percent}>{book.progressLabel ?? `${book.progress}%`}</Text>
                <MoreHorizontal color={colors.mutedText} size={22} />
              </View>
            </Pressable>
          ))
        )}
      </View>
    </Screen>
  );
}

function dedupeResumeList(items: unknown[]) {
  const unique = new Map<string, any>();
  for (const raw of items as any[]) {
    const key = `${raw.book_id || ""}::${raw.book_title || ""}`.toLowerCase();
    if (!unique.has(key)) {
      unique.set(key, raw);
      continue;
    }
    const existing = unique.get(key);
    const existingLast = existing?.last_read_at ? Date.parse(existing.last_read_at) : 0;
    const currentLast = raw?.last_read_at ? Date.parse(raw.last_read_at) : 0;
    if (currentLast >= existingLast) {
      unique.set(key, raw);
    }
  }
  return Array.from(unique.values());
}

function resolveCover(item: any, books: any[]) {
  if (item?.cover_url) return item.cover_url;
  const match = books.find((book) => book.id === item.book_id || book.title === item.book_title);
  return match?.coverUrl || FALLBACK_COVER;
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
