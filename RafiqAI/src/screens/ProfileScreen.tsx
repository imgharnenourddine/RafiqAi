import { useNavigation } from "@react-navigation/native";
import { Bell, ChevronRight, HelpCircle, Info, LogOut, Settings, UserRound } from "lucide-react-native";
import { Pressable, StyleSheet, Text, View } from "react-native";

import { AccessibilityBadge } from "../components/AccessibilityBadge";
import { Mascot } from "../components/Mascot";
import { Screen } from "../components/Screen";
import { colors } from "../constants/colors";
import { useUserStore } from "../store/userStore";
import { useContextGuidance } from "../utils/useContextGuidance";

export function ProfileScreen() {
  const navigation = useNavigation<any>();
  const profile = useUserStore((state) => state.profile);
  const user = useUserStore((state) => state.user);
  const logout = useUserStore((state) => state.logout);
  const setVoiceEnabled = useUserStore((state) => state.setVoiceEnabled);
  const voiceEnabled = user?.voice_enabled ?? profile.voice_enabled;
  const lang = user?.language_preference || profile.language;

  useContextGuidance({
    user,
    language: lang,
    screen: "ProfileScreen",
    message:
      lang === "english"
        ? "You are in your profile. You can change your preferences."
        : "Tu es dans ton profil. Tu peux modifier tes preferences.",
    contextKey: "profile"
  });

  async function handleLogout() {
    await logout();
    navigation.replace("Splash");
  }

  const languageLabel = user?.language_preference === "english" || profile.language === "english" ? "English" : "Français";
  const voiceEnabledLabel =
    lang === "english"
      ? voiceEnabled
        ? "Enabled"
        : "Disabled"
      : voiceEnabled
        ? "Active"
        : "Desactive";
  const disabilityLabel =
    user?.disability_type === "visual"
      ? "Vue"
      : user?.disability_type === "dyslexic"
        ? "Lecture / Dyslexie"
        : user?.disability_type === "illiterate"
          ? "Aide vocale"
          : "Normal";

  return (
    <Screen scroll contentStyle={styles.content}>
      <View style={styles.header}>
        <Text style={styles.title}>Profil</Text>
        <Settings color={colors.secondary} size={22} />
      </View>

      <View style={styles.profileCard}>
        <Mascot size={88} animated />
        <View style={styles.profileText}>
          <Text style={styles.name}>{user?.first_name || "Utilisateur non connecté"}</Text>
          <Text style={styles.email}>{user?.mother_name || user?.voice_signature || profile.email}</Text>
          <AccessibilityBadge mode={profile.smartMode} />
        </View>
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Preferences de lecture</Text>
        <SettingRow icon={UserRound} label="Langue de lecture" value={languageLabel} />
        <SettingRow
          icon={Bell}
          label={lang === "english" ? "Automatic voice guidance" : "Guidage vocal automatique"}
          value={voiceEnabledLabel}
          onPress={() => void setVoiceEnabled(!voiceEnabled)}
        />
        <SettingRow icon={Bell} label="Voix" value={profile.voice === "female" ? "Voix feminine" : "Voix masculine"} />
        <SettingRow icon={Settings} label="Vitesse de lecture" value={`${profile.speed.toFixed(2).replace(".00", "")}x`} />
        <SettingRow icon={HelpCircle} label="Mode" value={disabilityLabel} />
      </View>

      <View style={styles.section}>
        <SettingRow icon={HelpCircle} label="Aide & Support" value="" />
        <SettingRow icon={Info} label="A propos de RafiqAI" value="" />
      </View>

      <Pressable style={styles.logout} onPress={handleLogout} accessibilityRole="button">
        <LogOut color={colors.danger} size={20} />
        <Text style={styles.logoutText}>Deconnexion</Text>
      </Pressable>
    </Screen>
  );
}

function SettingRow({ icon: Icon, label, value, onPress }: { icon: typeof Settings; label: string; value: string; onPress?: () => void }) {
  return (
    <Pressable style={styles.row} onPress={onPress} accessibilityRole="button">
      <Icon color={colors.secondary} size={19} />
      <Text style={styles.rowLabel}>{label}</Text>
      {value ? <Text style={styles.rowValue}>{value}</Text> : null}
      <ChevronRight color={colors.mutedText} size={18} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  content: {
    gap: 18,
    paddingBottom: 106
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingTop: 8
  },
  title: {
    color: colors.text,
    fontSize: 28,
    fontWeight: "900"
  },
  profileCard: {
    borderRadius: 28,
    backgroundColor: colors.primaryPale,
    borderWidth: 1,
    borderColor: colors.creamLine,
    padding: 18,
    flexDirection: "row",
    alignItems: "center",
    gap: 14
  },
  profileText: {
    flex: 1,
    gap: 7
  },
  name: {
    color: colors.text,
    fontSize: 22,
    fontWeight: "900"
  },
  email: {
    color: colors.mutedText,
    fontSize: 14,
    fontWeight: "700"
  },
  section: {
    borderRadius: 24,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    overflow: "hidden"
  },
  sectionTitle: {
    color: colors.text,
    fontSize: 15,
    fontWeight: "900",
    paddingHorizontal: 16,
    paddingTop: 16,
    paddingBottom: 2
  },
  row: {
    minHeight: 58,
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingHorizontal: 16,
    borderBottomWidth: 1,
    borderBottomColor: colors.creamLine
  },
  rowLabel: {
    flex: 1,
    color: colors.text,
    fontSize: 14,
    fontWeight: "800"
  },
  rowValue: {
    color: colors.mutedText,
    fontSize: 13,
    fontWeight: "800"
  },
  logout: {
    minHeight: 58,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: "#FFDADA",
    backgroundColor: "#FFF8F8",
    paddingHorizontal: 16,
    flexDirection: "row",
    alignItems: "center",
    gap: 10
  },
  logoutText: {
    color: colors.danger,
    fontSize: 15,
    fontWeight: "900"
  }
});
