import { useEffect } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import { Mic } from "lucide-react-native";
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming
} from "react-native-reanimated";

import { colors } from "../constants/colors";
import { VoiceState } from "../types/voice";

interface VoiceButtonProps {
  state: VoiceState;
  onPress?: () => void;
  size?: number;
  dark?: boolean;
}

export function VoiceButton({ state, onPress, size = 82, dark = false }: VoiceButtonProps) {
  const pulse = useSharedValue(1);

  useEffect(() => {
    if (state === "listening" || state === "speaking") {
      pulse.value = withRepeat(
        withSequence(withTiming(1.22, { duration: 900 }), withTiming(1, { duration: 900 })),
        -1,
        true
      );
      return;
    }

    if (state === "processing") {
      pulse.value = withRepeat(
        withSequence(withTiming(1.12, { duration: 320 }), withTiming(0.96, { duration: 320 })),
        -1,
        true
      );
      return;
    }

    pulse.value = withTiming(1, { duration: 220 });
  }, [pulse, state]);

  const pulseStyle = useAnimatedStyle(() => ({
    transform: [{ scale: pulse.value }],
    opacity: state === "idle" ? 0.28 : 0.44
  }));

  return (
    <View style={{ width: size * 1.55, height: size * 1.55, alignItems: "center", justifyContent: "center" }}>
      <Animated.View
        style={[
          styles.pulse,
          {
            width: size * 1.42,
            height: size * 1.42,
            borderRadius: size,
            backgroundColor: dark ? "rgba(247,183,51,0.20)" : colors.primaryPale
          },
          pulseStyle
        ]}
      />
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Microphone RafiqAI"
        onPress={onPress}
        style={({ pressed }) => [
          styles.button,
          {
            width: size,
            height: size,
            borderRadius: size / 2,
            backgroundColor: colors.primary
          },
          pressed && styles.pressed
        ]}
      >
        <Mic color={colors.ink} size={Math.round(size * 0.43)} strokeWidth={2.2} />
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  pulse: {
    position: "absolute"
  },
  button: {
    alignItems: "center",
    justifyContent: "center",
    shadowColor: "#A06F00",
    shadowOpacity: 0.25,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 10 },
    elevation: 5
  },
  pressed: {
    transform: [{ scale: 0.96 }]
  }
});
