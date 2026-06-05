import { memo, useEffect } from "react";
import { StyleSheet, View } from "react-native";
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming
} from "react-native-reanimated";

import { colors } from "../constants/colors";

interface WaveformProps {
  active?: boolean;
  dark?: boolean;
  compact?: boolean;
}

const heights = [10, 18, 26, 14, 34, 50, 30, 42, 20, 16, 28, 12];

function WaveBar({ active, height, index, dark }: { active: boolean; height: number; index: number; dark?: boolean }) {
  const scale = useSharedValue(active ? 1 : 0.45);

  useEffect(() => {
    scale.value = active
      ? withRepeat(
          withTiming(1.25 + (index % 4) * 0.12, {
            duration: 480 + index * 35,
            easing: Easing.inOut(Easing.sin)
          }),
          -1,
          true
        )
      : withTiming(0.42, { duration: 240 });
  }, [active, index, scale]);

  const style = useAnimatedStyle(() => ({
    transform: [{ scaleY: scale.value }],
    opacity: active ? 1 : 0.55
  }));

  return (
    <Animated.View
      style={[
        styles.bar,
        {
          height,
          backgroundColor: dark ? colors.primary : colors.primary
        },
        style
      ]}
    />
  );
}

export const Waveform = memo(function Waveform({ active = false, dark = false, compact = false }: WaveformProps) {
  return (
    <View style={[styles.wrap, compact && styles.compact]}>
      {heights.map((height, index) => (
        <WaveBar key={`${height}-${index}`} active={active} height={compact ? height * 0.65 : height} index={index} dark={dark} />
      ))}
    </View>
  );
});

const styles = StyleSheet.create({
  wrap: {
    height: 62,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 5
  },
  compact: {
    height: 34,
    gap: 3
  },
  bar: {
    width: 3,
    borderRadius: 4
  }
});
