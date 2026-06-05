import { ActivityIndicator, Pressable, StyleSheet, Text, ViewStyle } from "react-native";
import { LucideIcon } from "lucide-react-native";

import { colors } from "../constants/colors";
import { radii } from "../constants/spacing";

interface AppButtonProps {
  title: string;
  onPress?: () => void;
  variant?: "primary" | "secondary" | "ghost" | "danger";
  icon?: LucideIcon;
  loading?: boolean;
  disabled?: boolean;
  style?: ViewStyle;
}

export function AppButton({
  title,
  onPress,
  variant = "primary",
  icon: Icon,
  loading,
  disabled,
  style
}: AppButtonProps) {
  const palette = getPalette(variant, Boolean(disabled));

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={title}
      disabled={disabled || loading}
      onPress={onPress}
      style={({ pressed }) => [
        styles.button,
        { backgroundColor: palette.background, borderColor: palette.border },
        pressed && !disabled ? styles.pressed : null,
        style
      ]}
    >
      {loading ? <ActivityIndicator color={palette.text} /> : null}
      {!loading && Icon ? <Icon color={palette.text} size={20} strokeWidth={2.1} /> : null}
      <Text style={[styles.text, { color: palette.text }]} numberOfLines={1}>
        {title}
      </Text>
    </Pressable>
  );
}

function getPalette(variant: AppButtonProps["variant"], disabled: boolean) {
  if (disabled) {
    return {
      background: "#EDE8DF",
      border: "#EDE8DF",
      text: colors.mutedText
    };
  }

  switch (variant) {
    case "secondary":
      return {
        background: colors.secondary,
        border: colors.secondary,
        text: colors.surface
      };
    case "ghost":
      return {
        background: "transparent",
        border: colors.border,
        text: colors.text
      };
    case "danger":
      return {
        background: "#FFF1F1",
        border: "#FFDADA",
        text: colors.danger
      };
    default:
      return {
        background: colors.primary,
        border: colors.primary,
        text: colors.ink
      };
  }
}

const styles = StyleSheet.create({
  button: {
    minHeight: 54,
    borderRadius: radii.round,
    borderWidth: 1,
    paddingHorizontal: 20,
    alignItems: "center",
    justifyContent: "center",
    flexDirection: "row",
    gap: 10
  },
  pressed: {
    transform: [{ scale: 0.98 }]
  },
  text: {
    fontSize: 16,
    fontWeight: "800"
  }
});
