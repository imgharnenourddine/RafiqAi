import { NativeStackScreenProps } from "@react-navigation/native-stack";
import { CameraView, useCameraPermissions } from "expo-camera";
import * as ImagePicker from "expo-image-picker";
import * as Speech from "expo-speech";
import { Image as ImageIcon, Zap } from "lucide-react-native";
import { useEffect, useRef, useState } from "react";
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from "react-native";

import { colors } from "../constants/colors";
import { ocrService } from "../services/ocrService";
import { useUserStore } from "../store/userStore";
import { RootStackParamList } from "../types/navigation";
import { getSpeechLocale, normalizeFrontendLanguage } from "../utils/language";
import { useContextGuidance } from "../utils/useContextGuidance";

type Props = NativeStackScreenProps<RootStackParamList, "ScanBook">;
type FoundBook = {
  id: string;
  title: string;
  author?: string;
  cover_url?: string | null;
  source?: string;
  available?: boolean;
};

export function ScanBookScreen({ navigation, route }: Props) {
  const [permission, requestPermission] = useCameraPermissions();
  const cameraRef = useRef<CameraView>(null);
  const [loading, setLoading] = useState(false);
  const [scannedText, setScannedText] = useState("");
  const [confidence, setConfidence] = useState(0);
  const [error, setError] = useState("");
  const [detectedTitle, setDetectedTitle] = useState("");
  const [booksFound, setBooksFound] = useState<FoundBook[]>([]);
  const user = useUserStore((state) => state.user);
  const lang = normalizeFrontendLanguage(user?.language_preference);

  useContextGuidance({
    user,
    language: lang,
    screen: "ScanBookScreen",
    message:
      lang === "english"
        ? "Scanner opened. Take a photo of the book cover, then I will search the library."
        : "Scanner ouvert. Prends une photo de la couverture du livre, puis je cherche dans le depot.",
    contextKey: "scan-book"
  });

  useEffect(() => {
    if (route.params?.autoCamera) {
      void openCamera();
    }
  }, [route.params?.autoCamera]);

  async function openCamera() {
    const { status } = await ImagePicker.requestCameraPermissionsAsync();
    if (status !== "granted") return;

    const result = await ImagePicker.launchCameraAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      quality: 0.8
    });

    if (!result.canceled && result.assets[0]) {
      await processImage(result.assets[0].uri);
    }
  }

  async function openGallery() {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== "granted") return;

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      quality: 0.8
    });

    if (!result.canceled && result.assets[0]) {
      await processImage(result.assets[0].uri);
    }
  }

  async function processImage(imageUri: string) {
    setLoading(true);
    setError("");
    setScannedText("");
    setDetectedTitle("");
    setBooksFound([]);

    const searchingMessage =
      lang === "english"
        ? "Please wait, I am searching for this book in the library."
        : "Attends, je recherche ce livre dans le depot.";
    Speech.speak(searchingMessage, {
      language: getSpeechLocale(lang),
      rate: 0.9
    });

    try {
      const result = await ocrService.scanAndRead(imageUri, lang, user?.disability_type || "none");
      const score = Number(result.confidence || 0);
      const normalizedScore = score <= 1 ? score * 100 : score;
      const foundBooks: FoundBook[] = Array.isArray(result.books_found) ? result.books_found : [];
      const text = result.cleaned_text || result.extracted_text || result.raw_text || "";

      setConfidence(normalizedScore);
      setDetectedTitle(result.detected_title || "");
      setScannedText(text);
      setBooksFound(foundBooks);

      if (normalizedScore < 50) {
        const message =
          lang === "english"
            ? "Image quality is too low. Please try again."
            : "Qualite insuffisante, reprends la photo.";
        setError(message);
        Speech.speak(message, {
          language: getSpeechLocale(lang),
          rate: 0.9
        });
        return;
      }

      if (foundBooks.length > 0) {
        const firstBook = foundBooks[0];
        const message =
          lang === "english"
            ? `I found ${firstBook.title}. Choose a result if you want to open the book.`
            : `J'ai trouve ${firstBook.title}. Choisis un resultat si tu veux ouvrir le livre.`;
        Speech.speak(message, {
          language: getSpeechLocale(lang),
          rate: 0.9
        });
        return;
      }

      const message = result.detected_title
        ? lang === "english"
          ? `Detected book: ${result.detected_title}. No available result found.`
          : `Livre detecte: ${result.detected_title}. Aucun resultat disponible.`
        : text
          ? lang === "english"
            ? "I extracted text, but I did not find a matching online book."
            : "J'ai extrait du texte, mais je n'ai pas trouve de livre correspondant en ligne."
          : lang === "english"
            ? "No book found. Try another photo."
            : "Aucun livre trouve. Reprends une photo.";
      setError(message);
      Speech.speak(message, {
        language: getSpeechLocale(lang),
        rate: 0.9
      });
    } catch {
      const message =
        lang === "english"
          ? "Scan is unavailable. Try again in a moment."
          : "Scan indisponible. Reessaie dans un instant.";
      setError(message);
      Speech.speak(message, {
        language: getSpeechLocale(lang),
        rate: 0.9
      });
    } finally {
      setLoading(false);
    }
  }

  function openFoundBook(book: FoundBook) {
    if (book.available === false) return;

    const message =
      lang === "english"
        ? `Opening ${book.title}.`
        : `J'ouvre ${book.title}.`;
    Speech.speak(message, {
      language: getSpeechLocale(lang),
      rate: 0.9
    });

    navigation.navigate("Reading", {
      bookId: book.id,
      bookTitle: book.title,
      author: book.author,
      coverUrl: book.cover_url || undefined,
      source: book.source || "open_library",
      chapter: 1,
      autoStartReading: false
    });
  }

  async function capture() {
    setLoading(true);
    try {
      const picture = await cameraRef.current?.takePictureAsync({ quality: 0.8 });
      if (picture?.uri) {
        await processImage(picture.uri);
      }
    } finally {
      setLoading(false);
    }
  }

  if (!permission?.granted) {
    return (
      <View style={styles.permission}>
        <Text style={styles.permissionTitle}>Autoriser la camera</Text>
        <Text style={styles.permissionText}>RafiqAI a besoin de la camera pour scanner les pages.</Text>
        <Pressable style={styles.permissionButton} onPress={requestPermission}>
          <Text style={styles.permissionButtonText}>Autoriser</Text>
        </Pressable>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <CameraView ref={cameraRef} style={StyleSheet.absoluteFill} facing="back" />
      <View style={styles.overlay} />
      <View style={styles.header}>
        <Pressable style={styles.smallButton} onPress={() => navigation.goBack()} accessibilityRole="button" accessibilityLabel="Retour">
          <Text style={styles.backText}>‹</Text>
        </Pressable>
        <Text style={styles.headerTitle}>Scanner un livre</Text>
        <Pressable style={styles.smallButton} accessibilityRole="button" accessibilityLabel="Flash">
          <Zap color={colors.surface} size={20} />
        </Pressable>
      </View>

      <View style={styles.scanFrame}>
        <Corner position="topLeft" />
        <Corner position="topRight" />
        <Corner position="bottomLeft" />
        <Corner position="bottomRight" />
      </View>

      <View style={[styles.instruction, booksFound.length ? styles.instructionWithResults : null]}>
        {loading ? <ActivityIndicator color={colors.primary} /> : null}
        <Text style={styles.instructionText}>
          {loading
            ? "Recherche du livre..."
            : error
              ? error
              : booksFound.length
                ? `${booksFound.length} resultat${booksFound.length > 1 ? "s" : ""} trouve${booksFound.length > 1 ? "s" : ""}. Choisis un livre pour l'ouvrir.`
              : detectedTitle
                ? `Livre detecte: ${detectedTitle}`
              : scannedText
                ? `Confiance ${Math.round(confidence)}%`
                : "Aligne le texte dans le cadre le plus clairement possible"}
        </Text>
        {booksFound.length ? (
          <View style={styles.resultsList}>
            {booksFound.slice(0, 4).map((book) => (
              <Pressable
                key={`${book.source || "book"}-${book.id}`}
                style={[styles.resultRow, book.available === false ? styles.resultRowDisabled : null]}
                onPress={() => openFoundBook(book)}
                disabled={book.available === false}
                accessibilityRole="button"
                accessibilityLabel={`Ouvrir ${book.title}`}
              >
                <View style={styles.resultText}>
                  <Text style={styles.resultTitle} numberOfLines={1}>{book.title}</Text>
                  <Text style={styles.resultAuthor} numberOfLines={1}>
                    {book.author || (lang === "english" ? "Unknown author" : "Auteur inconnu")}
                  </Text>
                </View>
                <Text style={styles.resultAction}>
                  {book.available === false
                    ? lang === "english" ? "Unavailable" : "Indisponible"
                    : lang === "english" ? "Open" : "Ouvrir"}
                </Text>
              </Pressable>
            ))}
          </View>
        ) : null}
      </View>

      <View style={styles.controls}>
        <Pressable style={styles.galleryButton} onPress={openGallery} accessibilityRole="button" accessibilityLabel="Galerie">
          <ImageIcon color={colors.surface} size={24} />
        </Pressable>
        <Pressable style={styles.captureOuter} onPress={capture} disabled={loading} accessibilityRole="button" accessibilityLabel="Capturer">
          <View style={styles.captureInner} />
        </Pressable>
        <View style={styles.galleryButton} />
      </View>
    </View>
  );
}

function Corner({ position }: { position: "topLeft" | "topRight" | "bottomLeft" | "bottomRight" }) {
  return <View style={[styles.corner, styles[position]]} />;
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.ink },
  overlay: { ...StyleSheet.absoluteFillObject, backgroundColor: "rgba(7,17,31,0.38)" },
  header: {
    position: "absolute",
    top: 54,
    left: 18,
    right: 18,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between"
  },
  smallButton: { width: 42, height: 42, borderRadius: 21, alignItems: "center", justifyContent: "center" },
  backText: { color: colors.surface, fontSize: 34, lineHeight: 38, fontWeight: "300" },
  headerTitle: { color: colors.surface, fontSize: 16, fontWeight: "900" },
  scanFrame: { position: "absolute", left: 34, right: 34, top: 160, height: 430 },
  corner: { position: "absolute", width: 42, height: 42, borderColor: colors.primary },
  topLeft: { left: 0, top: 0, borderLeftWidth: 4, borderTopWidth: 4, borderTopLeftRadius: 8 },
  topRight: { right: 0, top: 0, borderRightWidth: 4, borderTopWidth: 4, borderTopRightRadius: 8 },
  bottomLeft: { left: 0, bottom: 0, borderLeftWidth: 4, borderBottomWidth: 4, borderBottomLeftRadius: 8 },
  bottomRight: { right: 0, bottom: 0, borderRightWidth: 4, borderBottomWidth: 4, borderBottomRightRadius: 8 },
  instruction: {
    position: "absolute",
    left: 36,
    right: 36,
    bottom: 162,
    minHeight: 76,
    borderRadius: 20,
    backgroundColor: "rgba(7,17,31,0.78)",
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 18,
    paddingVertical: 12,
    gap: 8
  },
  instructionWithResults: {
    alignItems: "stretch",
    bottom: 144,
    minHeight: 208
  },
  instructionText: { color: colors.surface, textAlign: "center", fontSize: 16, lineHeight: 23, fontWeight: "800" },
  resultsList: {
    gap: 8
  },
  resultRow: {
    minHeight: 46,
    borderRadius: 14,
    backgroundColor: "rgba(255,255,255,0.12)",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 12,
    gap: 12
  },
  resultRowDisabled: {
    opacity: 0.55
  },
  resultText: {
    flex: 1,
    minWidth: 0
  },
  resultTitle: {
    color: colors.surface,
    fontSize: 14,
    fontWeight: "900"
  },
  resultAuthor: {
    color: "rgba(255,255,255,0.72)",
    fontSize: 12,
    fontWeight: "700",
    marginTop: 2
  },
  resultAction: {
    color: colors.primary,
    fontSize: 13,
    fontWeight: "900"
  },
  controls: {
    position: "absolute",
    left: 34,
    right: 34,
    bottom: 52,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between"
  },
  galleryButton: { width: 52, height: 52, borderRadius: 26, alignItems: "center", justifyContent: "center" },
  captureOuter: {
    width: 78,
    height: 78,
    borderRadius: 39,
    borderWidth: 4,
    borderColor: colors.surface,
    alignItems: "center",
    justifyContent: "center"
  },
  captureInner: { width: 60, height: 60, borderRadius: 30, backgroundColor: colors.surface },
  permission: { flex: 1, backgroundColor: colors.background, justifyContent: "center", padding: 24, gap: 14 },
  permissionTitle: { color: colors.text, fontSize: 28, fontWeight: "900" },
  permissionText: { color: colors.mutedText, fontSize: 16, lineHeight: 23 },
  permissionButton: {
    marginTop: 10,
    height: 54,
    borderRadius: 27,
    backgroundColor: colors.primary,
    alignItems: "center",
    justifyContent: "center"
  },
  permissionButtonText: { color: colors.ink, fontSize: 16, fontWeight: "900" }
});
