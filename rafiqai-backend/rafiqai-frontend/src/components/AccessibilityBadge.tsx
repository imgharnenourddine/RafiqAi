import { StyleSheet, Text, View } from "react-native";
import { Eye, Glasses, ScanEye, Type } from "lucide-react-native";

import { colors } from "../constants/colors";
import { radii } from "../constants/spacing";
import { SmartMode } from "../types/user";
import { getModeLabel } from "../utils/detectSmartMode";

interface AccessibilityBadgeProps {
  mode: SmartMode;
}

export function AccessibilityBadge({ mode }: AccessibilityBadgeProps) {
  const Icon = mode === "aveugle" ? ScanEye : mode === "malvoyant" ? Eye : mode === "dyslexie" ? Type : Glasses;

  return (
    <View style={styles.badge}>
      <Icon color={colors.secondary} size={17} strokeWidth={2.1} />
      <Text style={styles.text}>{getModeLabel(mode)}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    alignSelf: "flex-start",
    backgroundColor: colors.primaryPale,
    borderRadius: radii.round,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: 12,
    paddingVertical: 8,
    flexDirection: "row",
    alignItems: "center",
    gap: 8
  },
  text: {
    color: colors.secondary,
    fontSize: 12,
    fontWeight: "800"
  }
});
