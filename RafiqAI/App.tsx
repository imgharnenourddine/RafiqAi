import "react-native-gesture-handler";

import AsyncStorage from "@react-native-async-storage/async-storage";
import { NavigationContainer, createNavigationContainerRef } from "@react-navigation/native";
import { StatusBar } from "expo-status-bar";
import { useState } from "react";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { SafeAreaProvider } from "react-native-safe-area-context";

import { GlobalVoiceAgent } from "./src/components/GlobalVoiceAgent";
import { AppNavigator } from "./src/navigation/AppNavigator";
import { RootStackParamList } from "./src/types/navigation";

const navigationRef = createNavigationContainerRef<RootStackParamList>();

export default function App() {
  const [currentRouteName, setCurrentRouteName] = useState<string>("Splash");

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <NavigationContainer
          ref={navigationRef}
          onReady={() => setCurrentRouteName(navigationRef.getCurrentRoute()?.name || "Splash")}
          onStateChange={() => setCurrentRouteName(navigationRef.getCurrentRoute()?.name || "Splash")}
        >
          <StatusBar style="dark" />
          <AppNavigator />
          <GlobalVoiceAgent navigationRef={navigationRef} routeName={currentRouteName} />
        </NavigationContainer>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}
