import { PropsWithChildren } from "react";
import { ScrollView, StyleProp, StyleSheet, View, ViewStyle } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { colors } from "../constants/colors";

interface ScreenProps extends PropsWithChildren {
  dark?: boolean;
  scroll?: boolean;
  padded?: boolean;
  style?: StyleProp<ViewStyle>;
  contentStyle?: StyleProp<ViewStyle>;
}

export function Screen({ children, dark, scroll, padded = true, style, contentStyle }: ScreenProps) {
  const backgroundColor = dark ? colors.ink : colors.background;

  if (scroll) {
    return (
      <SafeAreaView style={[styles.safe, { backgroundColor }, style]}>
        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={[padded && styles.padded, contentStyle]}
        >
          {children}
        </ScrollView>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={[styles.safe, padded && styles.padded, { backgroundColor }, style]}>
      {children}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1
  },
  padded: {
    paddingHorizontal: 20,
    paddingVertical: 14
  }
});
