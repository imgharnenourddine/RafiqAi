import { NativeStackScreenProps } from "@react-navigation/native-stack";
import { Check, Circle } from "lucide-react-native";
import { useMemo, useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";

import { AppButton } from "../components/AppButton";
import { AccessibilityBadge } from "../components/AccessibilityBadge";
import { Mascot } from "../components/Mascot";
import { Screen } from "../components/Screen";
import { Waveform } from "../components/Waveform";
import { colors } from "../constants/colors";
import { RootStackParamList } from "../types/navigation";
import { SmartModeAnswers } from "../types/user";
import { useUserStore } from "../store/userStore";
import { detectSmartMode, getModeLabel } from "../utils/detectSmartMode";

type Props = NativeStackScreenProps<RootStackParamList, "SmartModeOnboarding">;

const questions = [
  {
    id: "vision",
    title: "Comment decrirais-tu ta vision ?",
    options: [
      { label: "Je vois bien", value: "good" },
      { label: "J'ai des difficultes a voir", value: "low_vision" },
      { label: "Je ne vois pas du tout", value: "blind" }
    ]
  },
  {
    id: "reading",
    title: "Lis-tu facilement les mots et les phrases ?",
    options: [
      { label: "Oui, sans probleme", value: "easy" },
      { label: "Parfois, c'est difficile", value: "sometimes" },
      { label: "Non, c'est tres difficile", value: "difficult" }
    ]
  },
  {
    id: "help",
    title: "As-tu besoin d'aide pour lire ?",
    options: [
      { label: "Non, je lis seul(e)", value: "none" },
      { label: "Un peu d'aide parfois", value: "sometimes" },
      { label: "Oui, souvent", value: "often" }
    ]
  }
] as const;

export function SmartModeOnboardingScreen({ navigation }: Props) {
  const [step, setStep] = useState(0);
  const [answers, setAnswers] = useState<SmartModeAnswers>({});
  const setSmartMode = useUserStore((state) => state.setSmartMode);
  const completeOnboarding = useUserStore((state) => state.completeOnboarding);
  const detectedMode = useMemo(() => detectSmartMode(answers), [answers]);
  const question = questions[step];
  const answerValue = answers[question.id];

  function select(value: string) {
    setAnswers((current) => ({ ...current, [question.id]: value }));
  }

  function next() {
    if (step < questions.length - 1) {
      setStep((current) => current + 1);
      return;
    }

    setSmartMode(detectedMode);
    completeOnboarding();
    navigation.replace("MainTabs");
  }

  return (
    <Screen scroll contentStyle={styles.content}>
      <View style={styles.header}>
        <Mascot size={92} animated />
        <Text style={styles.kicker}>Pour mieux t'aider</Text>
        <Text style={styles.title}>Je configure RafiqAI pour toi.</Text>
        <Waveform active compact />
      </View>

      <View style={styles.card}>
        <Text style={styles.progress}>Question {step + 1}/3</Text>
        <Text style={styles.question}>{question.title}</Text>
        <View style={styles.options}>
          {question.options.map((option) => {
            const selected = answerValue === option.value;

            return (
              <Pressable
                key={option.value}
                accessibilityRole="radio"
                accessibilityState={{ checked: selected }}
                onPress={() => select(option.value)}
                style={[styles.option, selected && styles.optionSelected]}
              >
                {selected ? <Check color={colors.secondary} size={18} /> : <Circle color={colors.mutedText} size={18} />}
                <Text style={[styles.optionText, selected && styles.optionTextSelected]}>{option.label}</Text>
              </Pressable>
            );
          })}
        </View>
      </View>

      <View style={styles.analysis}>
        <AccessibilityBadge mode={detectedMode} />
        <Text style={styles.analysisTitle}>{getModeLabel(detectedMode)} detecte</Text>
        <Text style={styles.analysisText}>
          L'interface adaptera la taille du texte, le contraste et l'aide vocale selon tes besoins.
        </Text>
      </View>

      <AppButton title={step === 2 ? "Activer mon mode" : "Continuer"} onPress={next} disabled={!answerValue} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: {
    gap: 20,
    paddingBottom: 32
  },
  header: {
    alignItems: "center",
    paddingTop: 14,
    gap: 8
  },
  kicker: {
    color: colors.mutedText,
    fontWeight: "700"
  },
  title: {
    color: colors.secondary,
    fontSize: 22,
    lineHeight: 28,
    fontWeight: "900",
    textAlign: "center"
  },
  card: {
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderWidth: 1,
    borderRadius: 28,
    padding: 20,
    gap: 18
  },
  progress: {
    color: colors.mutedText,
    fontSize: 13,
    fontWeight: "800"
  },
  question: {
    color: colors.text,
    fontSize: 22,
    lineHeight: 30,
    fontWeight: "900"
  },
  options: {
    gap: 10
  },
  option: {
    minHeight: 56,
    borderRadius: 18,
    backgroundColor: "#F8F4EC",
    borderWidth: 1,
    borderColor: colors.creamLine,
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 14,
    gap: 10
  },
  optionSelected: {
    backgroundColor: colors.primaryPale,
    borderColor: colors.primary
  },
  optionText: {
    color: colors.secondary,
    fontSize: 15,
    fontWeight: "700",
    flex: 1
  },
  optionTextSelected: {
    fontWeight: "900"
  },
  analysis: {
    borderRadius: 24,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 18,
    gap: 10
  },
  analysisTitle: {
    color: colors.text,
    fontSize: 18,
    fontWeight: "900"
  },
  analysisText: {
    color: colors.mutedText,
    fontSize: 14,
    lineHeight: 21,
    fontWeight: "600"
  }
});
