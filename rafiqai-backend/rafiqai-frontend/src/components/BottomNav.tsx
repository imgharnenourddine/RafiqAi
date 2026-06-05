import { BottomTabBarProps } from "@react-navigation/bottom-tabs";
import { BookOpen, Home, Library, Mic, UserRound } from "lucide-react-native";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { colors } from "../constants/colors";

const tabs = {
  Home: { label: "Accueil", Icon: Home },
  Library: { label: "Bibliotheque", Icon: Library },
  Voice: { label: "Micro", Icon: Mic },
  MyReadings: { label: "Mes lectures", Icon: BookOpen },
  Profile: { label: "Profil", Icon: UserRound }
} as const;

export function BottomNav({ state, descriptors, navigation }: BottomTabBarProps) {
  const insets = useSafeAreaInsets();

  return (
    <View style={[styles.wrap, { paddingBottom: Math.max(insets.bottom, 10) }]}>
      {state.routes.map((route) => {
        const descriptor = descriptors[route.key];
        const focused = state.index === state.routes.indexOf(route);
        const config = tabs[route.name as keyof typeof tabs];
        const Icon = config.Icon;

        return (
          <Pressable
            key={route.key}
            accessibilityRole="button"
            accessibilityState={focused ? { selected: true } : {}}
            accessibilityLabel={descriptor.options.tabBarAccessibilityLabel ?? config.label}
            onPress={() => navigation.navigate(route.name)}
            style={({ pressed }) => [
              styles.item,
              route.name === "Voice" && styles.voiceItem,
              pressed && styles.pressed
            ]}
          >
            <View style={[route.name === "Voice" && styles.voiceBubble, focused && route.name === "Voice" && styles.voiceBubbleActive]}>
              <Icon color={focused || route.name === "Voice" ? colors.ink : colors.secondary} size={route.name === "Voice" ? 29 : 22} strokeWidth={2} />
            </View>
            {route.name !== "Voice" ? (
              <Text style={[styles.label, focused && styles.labelActive]} numberOfLines={1}>
                {config.label}
              </Text>
            ) : null}
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-around",
    backgroundColor: colors.background,
    borderTopWidth: 1,
    borderTopColor: colors.creamLine,
    paddingTop: 8,
    paddingHorizontal: 8
  },
  item: {
    flex: 1,
    minHeight: 52,
    alignItems: "center",
    justifyContent: "center",
    gap: 3
  },
  voiceItem: {
    marginTop: -24
  },
  pressed: {
    transform: [{ scale: 0.96 }]
  },
  voiceBubble: {
    width: 62,
    height: 62,
    borderRadius: 31,
    backgroundColor: colors.primary,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 6,
    borderColor: colors.background,
    shadowColor: "#A06F00",
    shadowOpacity: 0.22,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 8 },
    elevation: 5
  },
  voiceBubbleActive: {
    backgroundColor: colors.primary
  },
  label: {
    color: colors.secondary,
    fontSize: 10,
    fontWeight: "700"
  },
  labelActive: {
    color: colors.primary,
    fontWeight: "900"
  }
});
