import { NavigationProp, useNavigation } from "@react-navigation/native";
import { Filter, Search } from "lucide-react-native";
import { useMemo, useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";

import { BookCard } from "../components/BookCard";
import { Screen } from "../components/Screen";
import { colors } from "../constants/colors";
import { useReadingStore } from "../store/readingStore";
import { RootStackParamList } from "../types/navigation";

const categories = ["Developpement personnel", "Religion", "Histoire", "Enfants"];

export function LibraryScreen() {
  const navigation = useNavigation<NavigationProp<RootStackParamList>>();
  const books = useReadingStore((state) => state.books);
  const setActiveBook = useReadingStore((state) => state.setActiveBook);
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<string>("Recommande");

  const filtered = useMemo(() => {
    return books.filter((book) => {
      const matchesQuery = `${book.title} ${book.author}`.toLowerCase().includes(query.toLowerCase());
      const matchesCategory = category === "Recommande" || book.category === category;
      return matchesQuery && matchesCategory;
    });
  }, [books, category, query]);

  function openBook(bookId: string) {
    setActiveBook(bookId);
    navigation.navigate("Reading", { bookId });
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
          onChangeText={setQuery}
          placeholder="Rechercher un livre ou un auteur"
          placeholderTextColor={colors.mutedText}
          style={styles.searchInput}
        />
      </View>

      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips}>
        {["Recommande", ...categories, "Nouveautes"].map((item) => (
          <Pressable
            key={item}
            onPress={() => setCategory(item)}
            style={[styles.chip, category === item && styles.chipActive]}
            accessibilityRole="button"
          >
            <Text style={[styles.chipText, category === item && styles.chipTextActive]}>{item}</Text>
          </Pressable>
        ))}
      </ScrollView>

      <View style={styles.sectionRow}>
        <Text style={styles.sectionTitle}>Pour toi</Text>
        <Text style={styles.seeAll}>Voir tout</Text>
      </View>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.bookRow}>
        {filtered.map((book) => (
          <BookCard key={book.id} book={book} onPress={() => openBook(book.id)} />
        ))}
      </ScrollView>

      <View style={styles.sectionRow}>
        <Text style={styles.sectionTitle}>Categories populaires</Text>
        <Text style={styles.seeAll}>Voir tout</Text>
      </View>
      <View style={styles.categoryGrid}>
        {categories.map((item) => (
          <Pressable key={item} style={styles.categoryCard} onPress={() => setCategory(item)} accessibilityRole="button">
            <View style={styles.categoryIcon}>
              <Text style={styles.categoryInitial}>{item[0]}</Text>
            </View>
            <Text style={styles.categoryText}>{item}</Text>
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
