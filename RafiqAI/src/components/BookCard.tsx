import { Image, Pressable, StyleSheet, Text, View } from "react-native";

import { colors } from "../constants/colors";
import { radii } from "../constants/spacing";
import { Book } from "../types/book";

interface BookCardProps {
  book: Book;
  horizontal?: boolean;
  onPress?: () => void;
}

export function BookCard({ book, horizontal, onPress }: BookCardProps) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${book.title}, ${book.author}`}
      onPress={onPress}
      style={({ pressed }) => [horizontal ? styles.row : styles.card, pressed && styles.pressed]}
    >
      <Image source={{ uri: book.coverUrl }} style={horizontal ? styles.rowCover : styles.cover} />
      <View style={horizontal ? styles.rowText : styles.textBlock}>
        <Text style={styles.title} numberOfLines={horizontal ? 1 : 2}>
          {book.title}
        </Text>
        <Text style={styles.author} numberOfLines={1}>
          {book.author}
        </Text>
        {horizontal ? <Progress progress={book.progress} /> : null}
      </View>
    </Pressable>
  );
}

export function Progress({ progress }: { progress: number }) {
  return (
    <View style={styles.progressTrack}>
      <View style={[styles.progressFill, { width: `${Math.max(2, Math.min(100, progress))}%` }]} />
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    width: 116
  },
  row: {
    backgroundColor: colors.surface,
    borderRadius: radii.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 12,
    flexDirection: "row",
    alignItems: "center",
    gap: 12
  },
  pressed: {
    transform: [{ scale: 0.985 }]
  },
  cover: {
    width: 104,
    height: 144,
    borderRadius: 12,
    backgroundColor: colors.primaryPale
  },
  rowCover: {
    width: 58,
    height: 80,
    borderRadius: 10,
    backgroundColor: colors.primaryPale
  },
  textBlock: {
    marginTop: 10,
    gap: 3
  },
  rowText: {
    flex: 1,
    gap: 5
  },
  title: {
    color: colors.text,
    fontSize: 14,
    lineHeight: 18,
    fontWeight: "800"
  },
  author: {
    color: colors.mutedText,
    fontSize: 12,
    lineHeight: 16,
    fontWeight: "600"
  },
  progressTrack: {
    height: 6,
    borderRadius: 999,
    backgroundColor: "#ECE8DD",
    marginTop: 7,
    overflow: "hidden"
  },
  progressFill: {
    height: "100%",
    borderRadius: 999,
    backgroundColor: colors.primary
  }
});
