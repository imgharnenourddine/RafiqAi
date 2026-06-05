import { useEffect } from "react";
import { StyleSheet, View } from "react-native";
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming
} from "react-native-reanimated";

import { colors } from "../constants/colors";

interface MascotProps {
  size?: number;
  animated?: boolean;
  dark?: boolean;
}

export function Mascot({ size = 150, animated = false, dark = false }: MascotProps) {
  const bob = useSharedValue(0);

  useEffect(() => {
    if (!animated) {
      bob.value = 0;
      return;
    }

    bob.value = withRepeat(
      withSequence(withTiming(-7, { duration: 1300 }), withTiming(4, { duration: 1300 })),
      -1,
      true
    );
  }, [animated, bob]);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: bob.value }]
  }));

  const faceSize = size * 0.68;
  const earSize = size * 0.22;

  return (
    <Animated.View style={[styles.wrap, { width: size, height: size }, animatedStyle]}>
      <View
        style={[
          styles.ring,
          {
            width: size,
            height: size,
            borderRadius: size / 2,
            backgroundColor: dark ? "rgba(247,183,51,0.10)" : colors.primaryPale,
            borderColor: dark ? "rgba(247,183,51,0.55)" : colors.primary
          }
        ]}
      />
      <View
        style={[
          styles.headphoneBand,
          {
            width: size * 0.74,
            height: size * 0.56,
            borderRadius: size,
            borderColor: dark ? colors.primary : colors.secondary
          }
        ]}
      />
      <View
        style={[
          styles.ear,
          styles.leftEar,
          {
            width: earSize,
            height: earSize * 1.28,
            borderRadius: earSize,
            backgroundColor: colors.primary
          }
        ]}
      />
      <View
        style={[
          styles.ear,
          styles.rightEar,
          {
            width: earSize,
            height: earSize * 1.28,
            borderRadius: earSize,
            backgroundColor: colors.primary
          }
        ]}
      />
      <View
        style={[
          styles.face,
          {
            width: faceSize,
            height: faceSize,
            borderRadius: faceSize / 2
          }
        ]}
      >
        <View style={styles.eyeRow}>
          <View style={styles.eye} />
          <View style={styles.eye} />
        </View>
        <View style={styles.smile} />
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    alignItems: "center",
    justifyContent: "center"
  },
  ring: {
    position: "absolute",
    borderWidth: 1
  },
  headphoneBand: {
    position: "absolute",
    top: "14%",
    borderTopWidth: 8,
    borderLeftWidth: 8,
    borderRightWidth: 8,
    borderBottomWidth: 0
  },
  ear: {
    position: "absolute",
    top: "38%"
  },
  leftEar: {
    left: "11%"
  },
  rightEar: {
    right: "11%"
  },
  face: {
    backgroundColor: "#FCFCFA",
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: "#E8E5DC",
    shadowColor: "#07111F",
    shadowOpacity: 0.14,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 10 }
  },
  eyeRow: {
    flexDirection: "row",
    gap: 22,
    marginTop: 8
  },
  eye: {
    width: 10,
    height: 14,
    borderRadius: 8,
    backgroundColor: colors.ink
  },
  smile: {
    width: 28,
    height: 14,
    borderBottomWidth: 3,
    borderColor: colors.ink,
    borderRadius: 18,
    marginTop: 12
  }
});
