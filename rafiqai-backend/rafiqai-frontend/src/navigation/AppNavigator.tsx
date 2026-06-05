import { createNativeStackNavigator } from "@react-navigation/native-stack";

import { RootStackParamList } from "../types/navigation";
import { BottomTabs } from "./BottomTabs";
import { SplashScreen } from "../screens/SplashScreen";
import { SmartModeOnboardingScreen } from "../screens/SmartModeOnboardingScreen";
import { ScanBookScreen } from "../screens/ScanBookScreen";
import { ReadingScreen } from "../screens/ReadingScreen";
import { VoiceCommandsScreen } from "../screens/VoiceCommandsScreen";
import { QAScreen } from "../screens/QAScreen";

const Stack = createNativeStackNavigator<RootStackParamList>();

export function AppNavigator() {
  return (
    <Stack.Navigator initialRouteName="Splash" screenOptions={{ headerShown: false }}>
      <Stack.Screen name="Splash" component={SplashScreen} />
      <Stack.Screen name="SmartModeOnboarding" component={SmartModeOnboardingScreen} />
      <Stack.Screen name="MainTabs" component={BottomTabs} />
      <Stack.Screen name="ScanBook" component={ScanBookScreen} />
      <Stack.Screen name="Reading" component={ReadingScreen} />
      <Stack.Screen name="VoiceCommands" component={VoiceCommandsScreen} />
      <Stack.Screen name="QA" component={QAScreen} />
    </Stack.Navigator>
  );
}
