import { createBottomTabNavigator } from "@react-navigation/bottom-tabs";

import { BottomNav } from "../components/BottomNav";
import { HomeScreen } from "../screens/HomeScreen";
import { LibraryScreen } from "../screens/LibraryScreen";
import { MyReadingsScreen } from "../screens/MyReadingsScreen";
import { ProfileScreen } from "../screens/ProfileScreen";
import { VoiceAssistantScreen } from "../screens/VoiceAssistantScreen";
import { BottomTabParamList } from "../types/navigation";

const Tab = createBottomTabNavigator<BottomTabParamList>();

export function BottomTabs() {
  return (
    <Tab.Navigator tabBar={(props) => <BottomNav {...props} />} screenOptions={{ headerShown: false }}>
      <Tab.Screen name="Home" component={HomeScreen} />
      <Tab.Screen name="Library" component={LibraryScreen} />
      <Tab.Screen name="Voice" component={VoiceAssistantScreen} />
      <Tab.Screen name="MyReadings" component={MyReadingsScreen} />
      <Tab.Screen name="Profile" component={ProfileScreen} />
    </Tab.Navigator>
  );
}
