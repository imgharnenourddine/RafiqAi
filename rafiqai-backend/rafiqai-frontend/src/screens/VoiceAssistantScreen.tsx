import { NavigationProp, useNavigation } from "@react-navigation/native";
import { StatusBar } from "expo-status-bar";
import { HelpCircle, Library, ScanLine } from "lucide-react-native";
import { StyleSheet, Text, View } from "react-native";

import { AppButton } from "../components/AppButton";
import { Mascot } from "../components/Mascot";
import { Screen } from "../components/Screen";
import { VoiceButton } from "../components/VoiceButton";
import { Waveform } from "../components/Waveform";
import { colors } from "../constants/colors";
import { RootStackParamList } from "../types/navigation";
import { useVoiceStore } from "../store/voiceStore";

export function VoiceAssistantScreen() {
  const navigation = useNavigation<NavigationProp<RootStackParamList>>();
  const voiceState = useVoiceStore((state) => state.state);
  const simulateCommand = useVoiceStore((state) => state.simulateCommand);

  async function listen() {
    const response = await simulateCommand("Rafiq, scanne un livre");
    if (response.action?.screen === "ScanBook") navigation.navigate("ScanBook");
  }

  return (
    <Screen dark style={styles.screen}>
      <StatusBar style="light" />
      <View style={styles.header}>
        <Text style={styles.greeting}>Salam !</Text>
        <Text style={styles.subtitle}>Comment puis-je t'aider ?</Text>
      </View>

      <View style={styles.center}>
        <Mascot size={202} animated dark />
        <Text style={styles.listening}>Je t'ecoute...</Text>
        <Waveform active={voiceState !== "idle"} dark />
      </View>

      <View style={styles.commands}>
        <AppButton title="Scanner" icon={ScanLine} onPress={() => navigation.navigate("ScanBook")} />
        <AppButton title="Bibliotheque" icon={Library} variant="ghost" onPress={() => navigation.navigate("MainTabs", { screen: "Library" })} />
        <AppButton title="Aide" icon={HelpCircle} variant="ghost" onPress={() => navigation.navigate("VoiceCommands")} />
      </View>

      <View style={styles.voiceWrap}>
        <VoiceButton state={voiceState} onPress={listen} dark />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  screen: {
    justifyContent: "space-between"
  },
  header: {
    alignItems: "center",
    paddingTop: 30,
    gap: 8
  },
  greeting: {
    color: colors.surface,
    fontSize: 32,
    fontWeight: "900"
  },
  subtitle: {
    color: "#CBD5E1",
    fontSize: 16,
    fontWeight: "600"
  },
  center: {
    alignItems: "center",
    gap: 16
  },
  listening: {
    color: colors.surface,
    fontSize: 17,
    fontWeight: "800"
  },
  commands: {
    flexDirection: "row",
    gap: 10
  },
  voiceWrap: {
    alignItems: "center",
    marginBottom: -6
  }
});
