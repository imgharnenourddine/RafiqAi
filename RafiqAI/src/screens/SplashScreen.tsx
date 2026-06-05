import { NativeStackScreenProps } from "@react-navigation/native-stack";
import { StatusBar } from "expo-status-bar";
import * as Speech from "expo-speech";
import { Mic } from "lucide-react-native";
import { useEffect, useState } from "react";
import { StyleSheet, Text, View } from "react-native";

import { AppButton } from "../components/AppButton";
import { Mascot } from "../components/Mascot";
import { Screen } from "../components/Screen";
import { Waveform } from "../components/Waveform";
import { colors } from "../constants/colors";
import { RootStackParamList } from "../types/navigation";
import { useUserStore } from "../store/userStore";
import { useContextGuidance } from "../utils/useContextGuidance";

type Props = NativeStackScreenProps<RootStackParamList, "Splash">;

export function SplashScreen({ navigation }: Props) {
  const checkAutoLogin = useUserStore((state) => state.checkAutoLogin);
  const setLoading = useUserStore((state) => state.setLoading);
  const [showGuestGuidance, setShowGuestGuidance] = useState(false);

  useContextGuidance({
    user: null,
    language: "french",
    screen: "SplashScreen",
    message: showGuestGuidance
      ? "Bienvenue dans RafiqAI. Je peux te guider avec la voix. Est-ce que tu veux commencer ?"
      : "",
    contextKey: "splash-guest",
    allowGuest: true
  });

  function getSpeechLocale(language: string) {
    return language === "english" ? "en-US" : "fr-FR";
  }

  useEffect(() => {
    const init = async () => {
      setLoading(true);
      const result = await checkAutoLogin();

      if (result.valid && result.user) {
        if (result.user.voice_enabled !== false && result.vocal_response) {
          const lang = result.user.language_preference === "english" ? "english" : "french";
          const msg =
            result.vocal_response?.[lang] ||
            result.vocal_response?.french ||
            result.vocal_response?.english;

          if (msg) {
            Speech.speak(msg, {
              language: getSpeechLocale(lang),
              rate: 0.9
            });
          }
        }
        navigation.replace("MainTabs", { screen: "Home" });
      } else {
        setShowGuestGuidance(true);
        setLoading(false);
      }
    };

    const timer = setTimeout(init, 2000);
    return () => clearTimeout(timer);
  }, [checkAutoLogin, navigation, setLoading]);

  function handleStart() {
    console.log("[RafiqAI] Commencer pressed");
    Speech.stop();
    navigation.navigate("SmartModeOnboarding");
  }

  return (
    <Screen style={styles.screen}>
      <StatusBar style="dark" />
      <View style={styles.top} />
      <View style={styles.center}>
        <Mascot size={188} animated />
        <Text style={styles.brand}>
          Rafiq<Text style={styles.brandAccent}>AI</Text>
        </Text>
        <Text style={styles.tagline}>Ta bibliotheque vocale intelligente</Text>
        <Waveform active compact />
      </View>
      <View style={styles.bottom}>
        <Text style={styles.helper}>Dis simplement</Text>
        <View style={styles.wakePill}>
          <Mic color={colors.ink} size={18} />
          <Text style={styles.wakeText}>Rafiq</Text>
        </View>
        <Text style={styles.helper}>pour ouvrir l'application</Text>
        <AppButton
          title="Commencer"
          onPress={handleStart}
          style={styles.button}
        />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1
  },
  top: {
    flex: 0.2
  },
  center: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: 12
  },
  brand: {
    color: colors.secondary,
    fontSize: 48,
    lineHeight: 54,
    fontWeight: "900"
  },
  brandAccent: {
    color: colors.primary
  },
  tagline: {
    color: colors.secondary,
    textAlign: "center",
    fontSize: 17,
    lineHeight: 24,
    maxWidth: 240,
    fontWeight: "600"
  },
  bottom: {
    alignItems: "center",
    paddingBottom: 22,
    gap: 10
  },
  helper: {
    color: colors.secondary,
    fontSize: 15,
    fontWeight: "600"
  },
  wakePill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    backgroundColor: colors.primaryPale,
    borderWidth: 1,
    borderColor: colors.creamLine,
    paddingHorizontal: 22,
    paddingVertical: 12,
    borderRadius: 24
  },
  wakeText: {
    color: colors.primary,
    fontSize: 22,
    fontWeight: "900"
  },
  button: {
    width: "100%",
    marginTop: 16
  }
});
