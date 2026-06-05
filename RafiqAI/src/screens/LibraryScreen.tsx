import { useNavigation } from "@react-navigation/native";
import { Filter, Search } from "lucide-react-native";
import { useEffect, useMemo, useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";

import { BookCard } from "../components/BookCard";
import { Screen } from "../components/Screen";
import { colors } from "../constants/colors";
import { bookService, normalizeBookFromBackend } from "../services/bookService";
import { useReadingStore } from "../store/readingStore";
import { useUserStore } from "../store/userStore";
import { Book } from "../types/book";
import { mockBooks } from "../data/mockBooks";
import { useContextGuidance } from "../utils/useContextGuidance";

const categories = [
  { label: "Recommande", key: "recommended" },
  { label: "Developpement personnel", key: "personal_development" },
  { label: "Religion", key: "religion" },
  { label: "Histoire", key: "history" },
  { label: "Enfants", key: "children" },
  { label: "Nouveautes", key: "new" }
];

export function LibraryScreen() {
  const navigation = useNavigation<any>();
  const setActiveBook = useReadingStore((state) => state.setActiveBook);
  const setBooksCache = useReadingStore((state) => state.setBooks);
  const user = useUserStore((state) => state.user);
  const [books, setBooks] = useState<any[]>([]);
  const [query, setQuery] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");
  const [category, setCategory] = useState<string>("Recommande");
  const [fallbackNotice, setFallbackNotice] = useState("");
  const lang = user?.language_preference || "french";

  useContextGuidance({
    user,
    language: lang,
    screen: "LibraryScreen",
    message:
      lang === "english"
        ? "You are in the library. You can search for a book or choose a category."
        : "Tu es dans la bibliotheque. Tu peux chercher un livre ou choisir une categorie.",
    contextKey: "library"
  });

  useEffect(() => {
    const selected = categories.find((item) => item.label === category) || categories[0];
    void loadCategoryBooks(selected);
  }, [lang]);

  async function loadPopularBooks() {
    setIsLoading(true);
    try {
      const data = await bookService.getPopularBooks(lang);
      const items = Array.isArray(data) ? data : [];
      setBooks(items);
      setBooksCache(items.map(normalizeBookFromBackend));
      setError("");
      setFallbackNotice("");
    } catch {
      setError("Bibliotheque en ligne indisponible. Verifie que le backend est lance.");
      setBooks(mockBooks);
      setFallbackNotice("Affichage temporaire des livres locaux (hors ligne).");
    } finally {
      setIsLoading(false);
    }
  }

  async function loadCategoryBooks(selected: { label: string; key: string }) {
    setIsLoading(true);
    try {
      if (selected.key === "recommended") {
        await loadPopularBooks();
        return;
      }
      const data = await bookService.searchBooks("", lang, 12, selected.key);
      const items = Array.isArray(data) ? data : data.books ?? [];
      setBooks(items);
      setBooksCache(items.map(normalizeBookFromBackend));
      setError("");
      setFallbackNotice("");
    } catch {
      setError("Recherche en ligne indisponible. Verifie que le backend est lance.");
      setBooks(mockBooks);
      setFallbackNotice("Affichage temporaire des livres locaux (hors ligne).");
    } finally {
      setIsLoading(false);
    }
  }

  async function searchBooks(searchText: string) {
    setQuery(searchText);
    if (!searchText.trim()) {
      const selected = categories.find((item) => item.label === category) || categories[0];
      await loadCategoryBooks(selected);
      return;
    }

    const selected = categories.find((item) => item.label === category) || categories[0];

    setIsLoading(true);
    try {
      const data = await bookService.searchBooks(searchText, lang, 12, selected.key);
      const items = Array.isArray(data) ? data : data.books ?? [];
      setBooks(items);
      setBooksCache(items.map(normalizeBookFromBackend));
      setError("");
      setFallbackNotice("");
    } catch {
      setError("Recherche en ligne indisponible. Verifie que le backend est lance.");
      setBooks(mockBooks);
      setFallbackNotice("Affichage temporaire des livres locaux (hors ligne).");
    } finally {
      setIsLoading(false);
    }
  }

  const displayBooks = useMemo(() => {
    return books.map(normalizeBookFromBackend);
  }, [books]);

  const filtered = useMemo(() => {
    return displayBooks.filter((book) => {
      const matchesQuery = `${book.title} ${book.author}`.toLowerCase().includes(query.toLowerCase());
      return matchesQuery;
    });
  }, [displayBooks, query]);

  function openBook(book: Book & { source?: string }) {
    setActiveBook(book.id);
    navigation.navigate("Reading", {
      bookId: book.id,
      bookTitle: book.title,
      author: book.author,
      coverUrl: book.coverUrl,
      progress: book.progress || 0,
      source: book.source || "open_library",
      chapter: 1
    });
  }

  return (
    <Screen scroll contentStyle={styles.content}>
      <View style={styles.header}>
        <Text style={styles.title}>Bibliotheque en ligne</Text>
        <Pressable style={styles.filterButton} accessibilityRole="button" accessibilityLabel="Filtrer">
          <Filter color={colors.secondary} size={21} />
        </Pressable>
      </View>

      <View style={styles.search}>
        <Search color={colors.mutedText} size={20} />
        <TextInput
          value={query}
          onChangeText={(text) => void searchBooks(text)}
          placeholder="Rechercher un livre ou un auteur"
          placeholderTextColor={colors.mutedText}
          style={styles.searchInput}
        />
      </View>

      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips}>
        {categories.map((item) => (
          <Pressable
            key={item.label}
            onPress={() => {
              setCategory(item.label);
              void loadCategoryBooks(item);
            }}
            style={[styles.chip, category === item.label && styles.chipActive]}
            accessibilityRole="button"
          >
            <Text style={[styles.chipText, category === item.label && styles.chipTextActive]}>{item.label}</Text>
          </Pressable>
        ))}
      </ScrollView>

      <View style={styles.sectionRow}>
        <Text style={styles.sectionTitle}>Pour toi</Text>
        <Text style={styles.seeAll}>{isLoading ? "Chargement..." : "Voir tout"}</Text>
      </View>
      {error ? <Text style={styles.errorText}>{error}</Text> : null}
      {fallbackNotice ? <Text style={styles.emptyText}>{fallbackNotice}</Text> : null}
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.bookRow}>
        {filtered.map((book) => (
          <BookCard key={`${book.source || "local"}-${book.id}`} book={book} onPress={() => openBook(book)} />
        ))}
      </ScrollView>
      {!isLoading && !filtered.length ? <Text style={styles.emptyText}>Aucun livre en ligne trouve pour le moment.</Text> : null}

      <View style={styles.sectionRow}>
        <Text style={styles.sectionTitle}>Categories populaires</Text>
        <Text style={styles.seeAll}>Voir tout</Text>
      </View>
      <View style={styles.categoryGrid}>
        {categories.slice(1, -1).map((item) => (
          <Pressable
            key={item.label}
            style={styles.categoryCard}
            onPress={() => {
              setCategory(item.label);
              void loadCategoryBooks(item);
            }}
            accessibilityRole="button"
          >
            <View style={styles.categoryIcon}>
              <Text style={styles.categoryInitial}>{item.label[0]}</Text>
            </View>
            <Text style={styles.categoryText}>{item.label}</Text>
          </Pressable>
        ))}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: {
    gap: 18,
    paddingBottom: 100
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingTop: 8
  },
  title: {
    color: colors.text,
    fontSize: 25,
    fontWeight: "900"
  },
  filterButton: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: colors.surface,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: colors.border
  },
  search: {
    minHeight: 58,
    borderRadius: 22,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 16,
    gap: 10
  },
  searchInput: {
    flex: 1,
    color: colors.text,
    fontSize: 15,
    fontWeight: "700"
  },
  chips: {
    gap: 8
  },
  chip: {
    height: 38,
    paddingHorizontal: 14,
    borderRadius: 19,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: "center",
    justifyContent: "center"
  },
  chipActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary
  },
  chipText: {
    color: colors.secondary,
    fontSize: 13,
    fontWeight: "800"
  },
  chipTextActive: {
    color: colors.ink
  },
  sectionRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between"
  },
  sectionTitle: {
    color: colors.text,
    fontSize: 18,
    fontWeight: "900"
  },
  seeAll: {
    color: colors.secondary,
    fontSize: 13,
    fontWeight: "800"
  },
  errorText: {
    color: colors.danger,
    fontSize: 13,
    fontWeight: "700"
  },
  emptyText: {
    color: colors.mutedText,
    fontSize: 14,
    fontWeight: "700"
  },
  bookRow: {
    gap: 14,
    paddingRight: 20
  },
  categoryGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 12
  },
  categoryCard: {
    width: "48%",
    minHeight: 106,
    borderRadius: 22,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 14,
    justifyContent: "space-between"
  },
  categoryIcon: {
    width: 42,
    height: 42,
    borderRadius: 16,
    backgroundColor: colors.primaryPale,
    alignItems: "center",
    justifyContent: "center"
  },
  categoryInitial: {
    color: colors.primary,
    fontSize: 19,
    fontWeight: "900"
  },
  categoryText: {
    color: colors.text,
    fontSize: 13,
    fontWeight: "900"
  }
});
