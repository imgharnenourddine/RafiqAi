import { NativeStackScreenProps } from "@react-navigation/native-stack";
import { CameraView, useCameraPermissions } from "expo-camera";
import { Image as ImageIcon, Zap } from "lucide-react-native";
import { useRef, useState } from "react";
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from "react-native";

import { colors } from "../constants/colors";
import { getMockScanResult } from "../services/bookService";
import { useReadingStore } from "../store/readingStore";
import { RootStackParamList } from "../types/navigation";

type Props = NativeStackScreenProps<RootStackParamList, "ScanBook">;

export function ScanBookScreen({ navigation }: Props) {
  const [permission, requestPermission] = useCameraPermissions();
  const cameraRef = useRef<CameraView>(null);
  const [loading, setLoading] = useState(false);
  const addScannedBook = useReadingStore((state) => state.addScannedBook);

  async function capture() {
    setLoading(true);
    try {
      await cameraRef.current?.takePictureAsync({ quality: 0.8 });
      await new Promise((resolve) => setTimeout(resolve, 1000));
      const result = getMockScanResult();
      const book = addScannedBook(result.text);
      navigation.replace("Reading", { bookId: book.id, scannedText: result.text });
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

      <View style={styles.instruction}>
        {loading ? <ActivityIndicator color={colors.primary} /> : null}
        <Text style={styles.instructionText}>{loading ? "Lecture du texte..." : "Aligne le texte dans le cadre le plus clairement possible"}</Text>
      </View>

      <View style={styles.controls}>
        <Pressable style={styles.galleryButton} accessibilityRole="button" accessibilityLabel="Galerie">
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
  container: {
    flex: 1,
    backgroundColor: colors.ink
  },
  overlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "rgba(7,17,31,0.38)"
  },
  header: {
    position: "absolute",
    top: 54,
    left: 18,
    right: 18,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between"
  },
  smallButton: {
    width: 42,
    height: 42,
    borderRadius: 21,
    alignItems: "center",
    justifyContent: "center"
  },
  backText: {
    color: colors.surface,
    fontSize: 34,
    lineHeight: 38,
    fontWeight: "300"
  },
  headerTitle: {
    color: colors.surface,
    fontSize: 16,
    fontWeight: "900"
  },
  scanFrame: {
    position: "absolute",
    left: 34,
    right: 34,
    top: 160,
    height: 430
  },
  corner: {
    position: "absolute",
    width: 42,
    height: 42,
    borderColor: colors.primary
  },
  topLeft: {
    left: 0,
    top: 0,
    borderLeftWidth: 4,
    borderTopWidth: 4,
    borderTopLeftRadius: 8
  },
  topRight: {
    right: 0,
    top: 0,
    borderRightWidth: 4,
    borderTopWidth: 4,
    borderTopRightRadius: 8
  },
  bottomLeft: {
    left: 0,
    bottom: 0,
    borderLeftWidth: 4,
    borderBottomWidth: 4,
    borderBottomLeftRadius: 8
  },
  bottomRight: {
    right: 0,
    bottom: 0,
    borderRightWidth: 4,
    borderBottomWidth: 4,
    borderBottomRightRadius: 8
  },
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
    gap: 8
  },
  instructionText: {
    color: colors.surface,
    textAlign: "center",
    fontSize: 16,
    lineHeight: 23,
    fontWeight: "800"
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
  galleryButton: {
    width: 52,
    height: 52,
    borderRadius: 26,
    alignItems: "center",
    justifyContent: "center"
  },
  captureOuter: {
    width: 78,
    height: 78,
    borderRadius: 39,
    borderWidth: 4,
    borderColor: colors.surface,
    alignItems: "center",
    justifyContent: "center"
  },
  captureInner: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: colors.surface
  },
  permission: {
    flex: 1,
    backgroundColor: colors.background,
    justifyContent: "center",
    padding: 24,
    gap: 14
  },
  permissionTitle: {
    color: colors.text,
    fontSize: 28,
    fontWeight: "900"
  },
  permissionText: {
    color: colors.mutedText,
    fontSize: 16,
    lineHeight: 23
  },
  permissionButton: {
    marginTop: 10,
    height: 54,
    borderRadius: 27,
    backgroundColor: colors.primary,
    alignItems: "center",
    justifyContent: "center"
  },
  permissionButtonText: {
    color: colors.ink,
    fontSize: 16,
    fontWeight: "900"
  }
});
