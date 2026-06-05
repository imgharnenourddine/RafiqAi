import { NativeStackScreenProps } from "@react-navigation/native-stack";
import * as Speech from "expo-speech";
import { Mic } from "lucide-react-native";
import { useEffect, useMemo, useRef, useState } from "react";
import { Pressable, StyleSheet, Text, TextInput, View } from "react-native";

import { AccessibilityBadge } from "../components/AccessibilityBadge";
import { AppButton } from "../components/AppButton";
import { Mascot } from "../components/Mascot";
import { Screen } from "../components/Screen";
import { Waveform } from "../components/Waveform";
import { colors } from "../constants/colors";
import { authService } from "../services/authService";
import { Voice, isVoiceRecognitionAvailable } from "../services/voiceRecognition";
import { useUserStore } from "../store/userStore";
import { RootStackParamList } from "../types/navigation";
import { SmartModeAnswers } from "../types/user";
import { detectSmartMode, getModeLabel } from "../utils/detectSmartMode";
import { useContextGuidance } from "../utils/useContextGuidance";

type Props = NativeStackScreenProps<RootStackParamList, "SmartModeOnboarding">;
type BackendLanguage = "french" | "english";
type OnboardingPhase = "idle" | "waiting_wake_word" | "language_select" | "backend_questions" | "manual_answer" | "identifying" | "done";

const smartModeQuestions = [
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

function normalizeFrontendLanguage(value?: string): BackendLanguage {
  if (!value) return "french";
  const normalized = value.toLowerCase();

  if (
    normalized.includes("english") ||
    normalized.includes("anglais") ||
    normalized.trim() === "en"
  ) {
    return "english";
  }

  return "french";
}

function getSpeechLocale(language: string) {
  return language === "english" ? "en-US" : "fr-FR";
}

function isWakeWord(text: string) {
  const normalized = text.toLowerCase().trim();
  if (
    normalized.includes("oui") ||
    normalized.includes("yes") ||
    normalized.includes("commencer") ||
    normalized.includes("start")
  ) {
    return true;
  }
  return normalized.includes("rafiq") || normalized.includes("رفيق");
}

function detectLanguageFromSpeech(answer: string): BackendLanguage {
  const normalized = answer.toLowerCase();

  if (
    normalized.includes("english") ||
    normalized.includes("anglais") ||
    normalized.trim() === "en"
  ) {
    return "english";
  }

  if (
    normalized.includes("french") ||
    normalized.includes("français") ||
    normalized.includes("francais") ||
    normalized.trim() === "fr"
  ) {
    return "french";
  }

  return "french";
}

export function SmartModeOnboardingScreen({ navigation }: Props) {
  const [step, setStep] = useState(0);
  const [answers, setAnswers] = useState<SmartModeAnswers>({});
  const setUser = useUserStore((state) => state.setUser);
  const setDetectedLanguage = useUserStore((state) => state.setDetectedLanguage);
  const detectedLanguage = useUserStore((state) => state.detectedLanguage);
  const currentQuestionIndex = useUserStore((state) => state.currentQuestionIndex);
  const addAnswer = useUserStore((state) => state.addAnswer);
  const nextQuestion = useUserStore((state) => state.nextQuestion);
  const setQuestionIndex = useUserStore((state) => state.setQuestionIndex);
  const collectedAnswers = useUserStore((state) => state.collectedAnswers);
  const resetAnswers = useUserStore((state) => state.resetAnswers);
  const setWelcomeMessage = useUserStore((state) => state.setWelcomeMessage);
  const [backendQuestions, setBackendQuestions] = useState<any[]>([]);
  const [isListening, setIsListening] = useState(false);
  const [autoSelectedOption, setAutoSelectedOption] = useState<any>(null);
  const [phase, setPhase] = useState<OnboardingPhase>("idle");
  const [wakeDetected, setWakeDetected] = useState(false);
  const [manualAnswer, setManualAnswer] = useState("");
  const [manualSilentMode, setManualSilentMode] = useState(false);
  const [isLoadingQuestions, setIsLoadingQuestions] = useState(false);
  const [onboardingError, setOnboardingError] = useState("");
  const languageRef = useRef<BackendLanguage>(normalizeFrontendLanguage(detectedLanguage));
  const phaseRef = useRef<OnboardingPhase>("idle");
  const manualSilentModeRef = useRef(false);
  const detectedMode = useMemo(() => detectSmartMode(answers), [answers]);
  const question = smartModeQuestions[step];
  const answerValue = answers[question.id];
  const displayedQuestionText =
    isLoadingQuestions
      ? "Chargement des questions..."
      : phase === "idle"
      ? "Prêt à configurer RafiqAI"
      : phase === "waiting_wake_word"
        ? "Dis Rafiq pour commencer"
      : phase === "language_select"
        ? "Choisis ta langue : français ou English"
        : backendQuestions[currentQuestionIndex]?.text || question.title;
  const displayedSecondaryText =
    phase === "idle"
      ? "Appuie sur le bouton puis dis Rafiq pour commencer."
      : phase === "waiting_wake_word"
        ? "Je t'écouterai seulement après ton appel."
      : phase === "language_select"
        ? "Dis français ou English."
        : "L'interface adaptera la taille du texte, le contraste et l'aide vocale selon tes besoins.";
  const buttonTitle =
    phase === "idle" || phase === "waiting_wake_word"
      ? "J'écoute Rafiq"
      : phase === "language_select"
        ? "Réessayer la langue"
        : "Réécouter la question";

  const accessibleDisplayedQuestionText =
    isLoadingQuestions
      ? "Chargement des questions..."
      : phase === "idle"
        ? "Est-ce que tu veux commencer ?"
        : phase === "waiting_wake_word"
          ? "Dis Rafiq ou oui pour commencer"
          : phase === "language_select"
            ? "Choisis ta langue : francais ou English"
            : backendQuestions[currentQuestionIndex]?.text || question.title;
  const accessibleDisplayedSecondaryText =
    phase === "idle"
      ? "Rafiq peut te guider avec la voix. Tu peux dire oui, dire Rafiq, ou utiliser le bouton."
      : phase === "waiting_wake_word"
        ? "Je t'ecoute pour demarrer la configuration."
        : phase === "language_select"
          ? "Dis francais ou English."
          : "L'interface adaptera la taille du texte, le contraste et l'aide vocale selon tes besoins.";
  const shouldSpeakOnboardingGuidance = phase === "idle";
  const onboardingGuidanceMessage =
    "RafiqAI va te poser trois questions simples. Si tu veux commencer, dis oui ou commencer.";

  useContextGuidance({
    user: null,
    language: languageRef.current,
    screen: "SmartModeOnboardingScreen",
    message: shouldSpeakOnboardingGuidance ? onboardingGuidanceMessage : "",
    contextKey: "onboarding-intro",
    allowGuest: true
  });

  useEffect(() => {
    languageRef.current = normalizeFrontendLanguage(detectedLanguage);
  }, [detectedLanguage]);

  useEffect(() => {
    phaseRef.current = phase;
  }, [phase]);

  useEffect(() => {
    manualSilentModeRef.current = manualSilentMode;
  }, [manualSilentMode]);

  useEffect(() => {
    resetAnswers();
    setStep(0);

    return () => {
      void Voice.destroy();
      Speech.stop();
    };
  }, []);

  function startWakeListening() {
    setManualSilentMode(false);
    if (!isVoiceRecognitionAvailable) {
      setPhase("waiting_wake_word");
      setIsListening(false);
      return;
    }
    setPhase("waiting_wake_word");
    setIsListening(true);
    Voice.start("fr-FR").catch(() => {
      setIsListening(false);
    });
  }

  function startManualLanguageSelection() {
    setManualSilentMode(true);
    setWakeDetected(true);
    setIsListening(false);
    setPhase("language_select");
  }

  function startLanguageDetection() {
    setManualSilentMode(false);
    setPhase("language_select");
    const msg = "Bonjour ! Tu préfères utiliser RafiqAI en français ou en anglais ? Say English or French.";
    Speech.speak(msg, {
      language: "fr-FR",
      rate: 0.85
    });

    setTimeout(startLanguageListening, 3500);
  }

  function startLanguageListening() {
    setIsListening(true);
    Voice.start("fr-FR").catch(() => {
      setIsListening(false);
    });
  }

  async function handleLanguageSelected(lang: string) {
    if (isLoadingQuestions) return;
    const selectedLang = normalizeFrontendLanguage(lang);
    languageRef.current = selectedLang;
    setDetectedLanguage(selectedLang);
    setOnboardingError("");
    setIsLoadingQuestions(true);

    const confirmations: Record<BackendLanguage, string> = {
      french: "Parfait, français.",
      english: "Great, English."
    };

    if (!manualSilentModeRef.current) {
      Speech.speak(confirmations[selectedLang], {
        language: getSpeechLocale(selectedLang),
        rate: 0.9
      });
    }

    try {
      const data = await authService.getQuestions(selectedLang);
      const questions = Array.isArray(data.questions) ? data.questions : [];
      if (!questions.length) {
        throw new Error("No questions returned");
      }

      resetAnswers();
      setBackendQuestions(questions);
      setPhase("backend_questions");
      setStep(0);

      setTimeout(() => {
        if (questions[0] && !manualSilentModeRef.current) {
          Speech.speak(questions[0].text, {
            language: getSpeechLocale(selectedLang),
            rate: 0.85
          });
        }
        if (isVoiceRecognitionAvailable) {
          startListening();
        } else {
          setPhase("manual_answer");
        }
      }, 300);
    } catch {
      setPhase("language_select");
      setOnboardingError("Impossible de charger les questions. Verifie que le backend est lance sur http://localhost:8000.");
    } finally {
      setIsLoadingQuestions(false);
    }
  }

  function startListening() {
    if (!isVoiceRecognitionAvailable) {
      setPhase("manual_answer");
      return;
    }
    setPhase("backend_questions");
    setIsListening(true);
    Voice.start(getSpeechLocale(languageRef.current)).catch(() => {
      setIsListening(false);
    });
  }

  async function handleVoiceAnswer(answer: string) {
    setIsListening(false);
    await Voice.stop();

    const result = await authService.answerQuestion(currentQuestionIndex, answer, languageRef.current);

    if (!result.success && result.retry) {
      if (!manualSilentModeRef.current) {
        Speech.speak(result.vocal_response, {
          language: getSpeechLocale(languageRef.current),
          rate: 0.85
        });
      }
      setTimeout(startListening, 1500);
      return;
    }

    if (result.frontend_command?.action === "auto_select") {
      setAutoSelectedOption({
        field: result.frontend_command.field,
        value: result.frontend_command.value,
        index: result.frontend_command.option_index
      });
    }

    if (result.frontend_command?.vocal_confirmation && !manualSilentModeRef.current) {
      Speech.speak(result.frontend_command.vocal_confirmation, {
        language: getSpeechLocale(languageRef.current),
        rate: 0.9
      });
    }

    const existingAnswers = useUserStore.getState().collectedAnswers;
    const nextAnswers = [...existingAnswers, answer];
    addAnswer(answer);

    if (currentQuestionIndex === 0) {
      const selectedLanguageAnswer = languageRef.current;
      addAnswer(selectedLanguageAnswer);
      setAutoSelectedOption({
        field: "language",
        value: selectedLanguageAnswer,
        index: selectedLanguageAnswer === "english" ? 0 : 1
      });
      void authService.answerQuestion(1, selectedLanguageAnswer, languageRef.current).catch(() => undefined);
      setQuestionIndex(2);
      setStep(2);
      const disabilityQuestion = backendQuestions[2];
      if (disabilityQuestion && !manualSilentModeRef.current) {
        Speech.speak(disabilityQuestion.text, {
          language: getSpeechLocale(languageRef.current),
          rate: 0.85
        });
      }
      setTimeout(startListening, 500);
      return;
    }

    if (result.identification_complete || currentQuestionIndex === 2) {
      await finalizeIdentification(nextAnswers);
      return;
    }

    nextQuestion();
    setStep((current) => Math.min(current + 1, smartModeQuestions.length - 1));

    const nextQ = backendQuestions[currentQuestionIndex + 1];
    if (nextQ) {
      setTimeout(() => {
        if (!manualSilentModeRef.current) {
          Speech.speak(nextQ.text, {
            language: getSpeechLocale(languageRef.current),
            rate: 0.85
          });
        }
        setTimeout(startListening, 1500);
      }, 1500);
    }
  }

  async function finalizeIdentification(finalAnswers: string[]) {
    setPhase("identifying");
    const result = await authService.identifyUser(finalAnswers, languageRef.current);

    if (result.success) {
      setPhase("done");
      setUser(result.user);
      setWelcomeMessage(manualSilentModeRef.current ? null : result.message);
      if (!manualSilentModeRef.current) {
        Speech.speak(result.message, {
          language: getSpeechLocale(languageRef.current),
          rate: 0.9
        });
      }
      setTimeout(() => {
        navigation.replace("MainTabs", { screen: "Home" });
      }, 3000);
    } else if (result.retry) {
      resetAnswers();
      setStep(0);
      if (!manualSilentModeRef.current) {
        Speech.speak(result.message, {
          language: getSpeechLocale(languageRef.current),
          rate: 0.85
        });
      }
      setTimeout(() => handleLanguageSelected(languageRef.current), 2000);
    }
  }

  useEffect(() => {
    Voice.onSpeechResults = (event) => {
      const text = event.value?.[0];
      if (!text) return;

      if (phaseRef.current === "waiting_wake_word") {
        if (isWakeWord(text)) {
          setIsListening(false);
          setWakeDetected(true);
          void Voice.stop();
          setTimeout(() => {
            startLanguageDetection();
          }, 500);
        } else {
          setIsListening(false);
          void Voice.stop();
          setTimeout(startWakeListening, 700);
        }
        return;
      }

      if (phaseRef.current === "language_select") {
        setIsListening(false);
        void Voice.stop();
        void handleLanguageSelected(detectLanguageFromSpeech(text));
        return;
      }

      if (phaseRef.current === "backend_questions") {
        void handleVoiceAnswer(text);
      }
    };

    Voice.onSpeechError = () => {
      setIsListening(false);

      setTimeout(() => {
        if (phaseRef.current === "waiting_wake_word") {
          startWakeListening();
        } else if (phaseRef.current === "language_select") {
          startLanguageListening();
        } else if (phaseRef.current === "backend_questions") {
          startListening();
        }
      }, 1000);
    };
  }, [currentQuestionIndex, collectedAnswers, detectedLanguage, backendQuestions]);

  function select(value: string) {
    setAnswers((current) => ({ ...current, [question.id]: value }));
  }

  function next() {
    if (phase === "idle" || phase === "waiting_wake_word") {
      setWakeDetected(true);
      startLanguageDetection();
    } else if (phase === "language_select") {
      startLanguageListening();
    } else {
      startListening();
    }
  }

  return (
    <Screen scroll contentStyle={styles.content}>
      <View style={styles.header}>
        <Mascot size={92} animated />
        <Text style={styles.kicker}>Pour mieux t'aider</Text>
        <Text style={styles.title}>{wakeDetected ? "Je configure RafiqAI pour toi." : "RafiqAI attend ton appel."}</Text>
        <Waveform active={isListening} compact />
      </View>

      <View style={styles.card}>
        <Text style={styles.progress}>{phase === "backend_questions" || phase === "manual_answer" ? `Question ${currentQuestionIndex + 1}/3` : "Assistant vocal"}</Text>
        <Text style={styles.question}>{accessibleDisplayedQuestionText}</Text>
        <View style={styles.options}>
          {(phase === "idle" || phase === "waiting_wake_word") ? (
            <Pressable
              style={styles.option}
              onPress={() => {
                setWakeDetected(true);
                startLanguageDetection();
              }}
              accessibilityRole="button"
            >
              <Mic color={colors.mutedText} size={18} />
              <Text style={styles.optionText}>Oui, commencer</Text>
            </Pressable>
          ) : null}
          {phase === "language_select" ? (
            <>
              <Pressable style={styles.option} onPress={() => void handleLanguageSelected("french")} accessibilityRole="button">
                <Mic color={colors.mutedText} size={18} />
                <Text style={styles.optionText}>Francais</Text>
              </Pressable>
              <Pressable style={styles.option} onPress={() => void handleLanguageSelected("english")} accessibilityRole="button">
                <Mic color={colors.mutedText} size={18} />
                <Text style={styles.optionText}>English</Text>
              </Pressable>
            </>
          ) : null}
          {(phase === "backend_questions" || phase === "manual_answer") && currentQuestionIndex === 1 ? (
            <>
              <Pressable style={styles.option} onPress={() => void handleVoiceAnswer("french")} accessibilityRole="button">
                <Mic color={colors.mutedText} size={18} />
                <Text style={styles.optionText}>Francais</Text>
              </Pressable>
              <Pressable style={styles.option} onPress={() => void handleVoiceAnswer("english")} accessibilityRole="button">
                <Mic color={colors.mutedText} size={18} />
                <Text style={styles.optionText}>English</Text>
              </Pressable>
            </>
          ) : null}
          {(phase === "backend_questions" || phase === "manual_answer") && currentQuestionIndex === 2 ? (
            <>
              <Pressable style={styles.option} onPress={() => void handleVoiceAnswer("vue")} accessibilityRole="button">
                <Mic color={colors.mutedText} size={18} />
                <Text style={styles.optionText}>Aide pour la vue</Text>
              </Pressable>
              <Pressable style={styles.option} onPress={() => void handleVoiceAnswer("lecture")} accessibilityRole="button">
                <Mic color={colors.mutedText} size={18} />
                <Text style={styles.optionText}>Aide pour la lecture</Text>
              </Pressable>
              <Pressable style={styles.option} onPress={() => void handleVoiceAnswer("rien")} accessibilityRole="button">
                <Mic color={colors.mutedText} size={18} />
                <Text style={styles.optionText}>Rien de special</Text>
              </Pressable>
            </>
          ) : null}
          {(phase === "backend_questions" || phase === "manual_answer") && currentQuestionIndex !== 1 && currentQuestionIndex !== 2 ? (
            <>
              <TextInput
                value={manualAnswer}
                onChangeText={setManualAnswer}
                placeholder="Ecris ta reponse..."
                placeholderTextColor={colors.mutedText}
                style={styles.manualInput}
              />
              <Pressable
                style={styles.option}
                onPress={() => {
                  const answer = manualAnswer.trim();
                  if (!answer) return;
                  setManualAnswer("");
                  void handleVoiceAnswer(answer);
                }}
                accessibilityRole="button"
              >
                <Mic color={colors.mutedText} size={18} />
                <Text style={styles.optionText}>Envoyer la reponse</Text>
              </Pressable>
            </>
          ) : null}
          {false && !isVoiceRecognitionAvailable && phase === "waiting_wake_word" ? (
            <>
              <Pressable style={styles.option} onPress={startLanguageDetection} accessibilityRole="button">
                <Mic color={colors.mutedText} size={18} />
                <Text style={styles.optionText}>Simuler Rafiq</Text>
              </Pressable>
              <Pressable style={styles.option} onPress={startManualLanguageSelection} accessibilityRole="button">
                <Mic color={colors.mutedText} size={18} />
                <Text style={styles.optionText}>Continuer sans micro</Text>
              </Pressable>
            </>
          ) : null}
          {false && !isVoiceRecognitionAvailable && phase === "language_select" ? (
            <>
              <Pressable style={styles.option} onPress={() => void handleLanguageSelected("french")} accessibilityRole="button">
                <Mic color={colors.mutedText} size={18} />
                <Text style={styles.optionText}>Français</Text>
              </Pressable>
              <Pressable style={styles.option} onPress={() => void handleLanguageSelected("english")} accessibilityRole="button">
                <Mic color={colors.mutedText} size={18} />
                <Text style={styles.optionText}>{isLoadingQuestions ? "Loading..." : "English"}</Text>
              </Pressable>
            </>
          ) : null}
          {onboardingError ? <Text style={styles.errorText}>{onboardingError}</Text> : null}
          {false && !isVoiceRecognitionAvailable && phase === "manual_answer" ? (
            <>
              {currentQuestionIndex === 2 ? (
                <>
                  <Pressable style={styles.option} onPress={() => void handleVoiceAnswer("vue")} accessibilityRole="button">
                    <Mic color={colors.mutedText} size={18} />
                    <Text style={styles.optionText}>Aide pour la vue</Text>
                  </Pressable>
                  <Pressable style={styles.option} onPress={() => void handleVoiceAnswer("lecture")} accessibilityRole="button">
                    <Mic color={colors.mutedText} size={18} />
                    <Text style={styles.optionText}>Aide pour la lecture</Text>
                  </Pressable>
                  <Pressable style={styles.option} onPress={() => void handleVoiceAnswer("rien")} accessibilityRole="button">
                    <Mic color={colors.mutedText} size={18} />
                    <Text style={styles.optionText}>Rien de special</Text>
                  </Pressable>
                </>
              ) : null}
              <TextInput
                value={manualAnswer}
                onChangeText={setManualAnswer}
                placeholder="Écris ta réponse..."
                placeholderTextColor={colors.mutedText}
                style={styles.manualInput}
              />
              <Pressable
                style={styles.option}
                onPress={() => {
                  const answer = manualAnswer.trim();
                  if (!answer) return;
                  setManualAnswer("");
                  void handleVoiceAnswer(answer);
                }}
                accessibilityRole="button"
              >
                <Mic color={colors.mutedText} size={18} />
                <Text style={styles.optionText}>Envoyer la réponse</Text>
              </Pressable>
            </>
          ) : null}
          {autoSelectedOption ? (
            <View style={[styles.option, styles.optionSelected]}>
              <Mic color={colors.secondary} size={18} />
              <Text style={[styles.optionText, styles.optionTextSelected]}>{String(autoSelectedOption.value)}</Text>
            </View>
          ) : null}
        </View>
      </View>

      <View style={styles.analysis}>
        <AccessibilityBadge mode={detectedMode} />
        <Text style={styles.analysisTitle}>{getModeLabel(detectedMode)} detecte</Text>
        <Text style={styles.analysisText}>{accessibleDisplayedSecondaryText}</Text>
      </View>

      <AppButton title={buttonTitle} onPress={next} />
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
  errorText: {
    color: colors.danger,
    fontSize: 13,
    lineHeight: 19,
    fontWeight: "700"
  },
  manualInput: {
    minHeight: 54,
    borderRadius: 18,
    backgroundColor: "#F8F4EC",
    borderWidth: 1,
    borderColor: colors.creamLine,
    paddingHorizontal: 14,
    color: colors.secondary,
    fontSize: 15,
    fontWeight: "700"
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
