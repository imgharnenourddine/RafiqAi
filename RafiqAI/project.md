# RafiqAI — React Native Frontend App

RafiqAI is a voice-first AI reading assistant that helps visually impaired, dyslexic, and illiterate users scan books, listen to them, ask questions, and control the whole app using voice.

## Main Concept

RafiqAI is not a normal reading app.

It is a fully voice-first mobile experience where the user can say things like:

- “Rafiq, scanne un livre”
- “Rafiq, continue ma lecture”
- “Rafiq, explique ce paragraphe”
- “Rafiq, ralentis la voix”
- “Rafiq, cherche un livre sur l’histoire du Maroc”

The app should support:

- Darija
- Arabic
- French

---

# 1. Tech Stack

Use:

- React Native
- Expo
- TypeScript
- React Navigation
- Zustand or Redux Toolkit for state management
- Axios for backend calls
- Expo AV for audio playback
- Expo Camera for book scanning
- Expo Speech or backend TTS audio playback
- AsyncStorage for local persistence
- React Native Reanimated for smooth animations

Recommended setup:

```bash
npx create-expo-app rafiqai-app -t expo-template-blank-typescript
cd rafiqai-app

Install packages:

npm install @react-navigation/native @react-navigation/native-stack @react-navigation/bottom-tabs
npm install react-native-screens react-native-safe-area-context
npm install axios zustand
npm install expo-camera expo-av expo-speech expo-file-system
npm install @react-native-async-storage/async-storage
npm install react-native-reanimated
npm install lucide-react-native
2. App Identity
Brand Name

RafiqAI

Tagline

Ta bibliothèque vocale intelligente

Style

The UI should feel:

Friendly
Accessible
Clean
Warm
Voice-first
Simple for non-technical users
Colors
const colors = {
  primary: "#F7B733", // warm yellow / gold
  secondary: "#0B1F3A", // dark navy
  background: "#FFF9EE", // soft cream
  surface: "#FFFFFF",
  text: "#101828",
  mutedText: "#667085",
  border: "#E6E0D5",
  success: "#22C55E",
  danger: "#EF4444",
};
Typography

Use simple readable fonts.

Recommended:

Headings: rounded bold font
Body: clean sans-serif
Large text mode for accessibility
3. App Screens

Build these main screens:

1. Splash / Wake Word Screen

Purpose:

Introduce RafiqAI and show that the app is voice-first.

UI:

Logo / mascot
Text: “Dis simplement ‘Rafiq’”
Button: “Commencer”
Small text: “Ta bibliothèque vocale intelligente”

Voice behavior:

The app should visually show that it is listening.

Example layout:

[ Mascot Logo ]

RafiqAI
Ta bibliothèque vocale intelligente

Dis simplement
“Rafiq”

[ Commencer ]
2. Voice Assistant Ready Screen

Purpose:

Main listening screen.

UI:

Dark mode style
Big mascot face in center
Animated glowing ring around mascot
Audio waveform animation
Big microphone button
Text: “Je t’écoute…”

Voice commands:

“Scanne un livre”
“Continue ma lecture”
“Pose une question”
“Ouvre ma bibliothèque”
3. Home Screen

Purpose:

Main dashboard.

UI sections:

Greeting: “Salam ! 👋”
Subtitle: “Que veux-tu faire aujourd’hui ?”
Main card: “Scanner un livre”
Smaller cards:
Bibliothèque en ligne
Mes lectures
Poser une question
Commandes vocales
Bottom mini player for last book

Bottom navigation:

Accueil
Bibliothèque
Micro
Mes lectures
Profil
4. Scan Book Screen

Purpose:

Use camera to scan book pages.

UI:

Camera preview full screen
Yellow scan corners
Instruction text:
“Aligne le texte dans le cadre”
Capture button
Flash icon
Gallery icon

After capture:

Show loading:
“Lecture du texte…”
Send image to backend OCR API
Receive extracted text
Navigate to Reading Screen
5. Reading Screen

Purpose:

Listen to book content.

UI:

Book cover
Book title
Author
Chapter
Progress bar
Play / pause button
Forward 10 seconds
Backward 10 seconds
Voice language selector
Speed selector
Mode selector

Controls:

Voice: Darija / Arabic / French
Speed: 0.75x / 1x / 1.25x / 1.5x
Mode:
Normal
Malvoyant
Dyslexie
Aveugle
6. Online Library Screen

Purpose:

Show available books.

UI:

Search bar
Filter icon
Recommended books
Categories:
Développement personnel
Religion
Histoire
Enfants
Book cards with cover, title, author

Voice support:

User can say:

“Cherche un livre sur l’histoire du Maroc”
“Ouvre Les Misérables”
“Lis le premier livre”
7. Voice Commands Screen

Purpose:

Teach users what they can say.

UI:

Show command examples:

“Rafiq, scanne un livre”
“Rafiq, continue ma lecture”
“Rafiq, explique ce mot”
“Rafiq, ralentis la voix”
“Rafiq, change la langue”
“Rafiq, aide-moi”
8. Q&A Screen

Purpose:

User asks questions about the book.

UI:

Chat style interface
User messages on right
AI answers on left
Speaker icon to listen to each answer
Voice input bar at bottom

Example:

User:

De quoi parle ce chapitre ?

AI:

Ce chapitre parle du voyage du personnage principal et de la leçon qu’il apprend.

9. My Readings Screen

Purpose:

Show reading history.

Tabs:

En cours
Terminés
Signets

Each item:

Book cover
Title
Author
Progress
More button
10. Profile & Settings Screen

Purpose:

User preferences.

Sections:

User profile
Reading preferences
Language
Voice
Reading speed
Accessibility mode
Help & support
About RafiqAI
Logout
4. Smart Mode Detection

The first onboarding should detect the user profile.

Onboarding Questions

Ask 3 questions by voice and UI.

Question 1
Comment décrirais-tu ta vision ?
- Je vois bien
- J’ai des difficultés à voir
- Je ne vois pas du tout
Question 2
Lis-tu facilement les mots et les phrases ?
- Oui, sans problème
- Parfois, c’est difficile
- Non, c’est très difficile
Question 3
As-tu besoin d’aide pour lire ?
- Non, je lis seul(e)
- Un peu d’aide parfois
- Oui, souvent
Detection Logic
type SmartMode = "normal" | "malvoyant" | "dyslexie" | "aveugle";

function detectSmartMode(answers) {
  if (answers.vision === "blind") return "aveugle";
  if (answers.vision === "low_vision") return "malvoyant";
  if (answers.reading === "difficult") return "dyslexie";
  return "normal";
}
Mode Effects
Normal Mode
Standard UI
Normal text size
Normal contrast
Malvoyant Mode
Bigger text
Higher contrast
Bigger buttons
Voice guidance enabled
Dyslexie Mode
More spacing
Simple text blocks
Dyslexia-friendly font
Automatic simplification enabled
Aveugle Mode
Full voice-first mode
Minimal visual dependency
Every action confirmed by voice
Large microphone button
5. App Logic

Main app flow:

User speaks
↓
Frontend records voice
↓
Send audio to backend
↓
Backend converts speech to text
↓
Backend detects intent
↓
Frontend receives action
↓
Frontend navigates or performs task
↓
AI responds with text/audio
↓
App plays voice response
6. Backend API Contract

Use this base URL:

const API_BASE_URL = "http://localhost:8000/api";
1. Voice Command API
POST /voice/command

Request:

FormData {
  audio: File
  userId: string
  currentScreen: string
}

Response:

{
  "transcript": "Rafiq, scanne un livre",
  "intent": "scan_book",
  "responseText": "D'accord, j'ouvre la caméra.",
  "action": {
    "type": "NAVIGATE",
    "screen": "ScanBook"
  }
}
2. OCR Scan API
POST /book/scan

Request:

FormData {
  image: File
  userId: string
}

Response:

{
  "text": "Extracted book text here...",
  "language": "ar",
  "confidence": 0.92
}
3. Text To Speech API
POST /tts

Request:

{
  "text": "Bonjour, je vais lire ce chapitre.",
  "language": "fr",
  "voice": "female",
  "speed": 1
}

Response:

{
  "audioUrl": "https://server.com/audio/file.mp3"
}
4. Ask Book API
POST /book/ask

Request:

{
  "bookId": "book_123",
  "question": "De quoi parle ce chapitre ?",
  "language": "fr"
}

Response:

{
  "answer": "Ce chapitre parle du voyage du personnage principal..."
}
7. Folder Structure

Use this structure:

src/
  assets/
    images/
    icons/

  components/
    AppButton.tsx
    AppCard.tsx
    Mascot.tsx
    VoiceButton.tsx
    Waveform.tsx
    BookCard.tsx
    BottomNav.tsx
    AccessibilityBadge.tsx

  screens/
    SplashScreen.tsx
    VoiceAssistantScreen.tsx
    HomeScreen.tsx
    ScanBookScreen.tsx
    ReadingScreen.tsx
    LibraryScreen.tsx
    VoiceCommandsScreen.tsx
    QAScreen.tsx
    MyReadingsScreen.tsx
    ProfileScreen.tsx
    SmartModeOnboardingScreen.tsx

  navigation/
    AppNavigator.tsx
    BottomTabs.tsx

  services/
    api.ts
    voiceService.ts
    bookService.ts
    ttsService.ts

  store/
    userStore.ts
    readingStore.ts
    voiceStore.ts

  types/
    book.ts
    user.ts
    voice.ts

  constants/
    colors.ts
    spacing.ts
    typography.ts

  utils/
    detectSmartMode.ts
    permissions.ts
8. Main Types
export type Language = "darija" | "ar" | "fr";

export type SmartMode = "normal" | "malvoyant" | "dyslexie" | "aveugle";

export type VoiceIntent =
  | "scan_book"
  | "continue_reading"
  | "ask_question"
  | "open_library"
  | "change_voice"
  | "change_speed"
  | "help";

export interface UserProfile {
  id: string;
  name: string;
  language: Language;
  voice: "male" | "female";
  speed: number;
  smartMode: SmartMode;
}

export interface Book {
  id: string;
  title: string;
  author: string;
  coverUrl: string;
  progress: number;
  currentChapter?: string;
}

export interface VoiceCommandResponse {
  transcript: string;
  intent: VoiceIntent;
  responseText: string;
  action?: {
    type: "NAVIGATE" | "PLAY_AUDIO" | "UPDATE_SETTING" | "NONE";
    screen?: string;
    payload?: any;
  };
}
9. Key Components
VoiceButton

A large circular microphone button.

States:

idle
listening
processing
speaking
<VoiceButton
  state="listening"
  onPress={startListening}
/>
Mascot

Friendly RafiqAI assistant face with headphones.

<Mascot size={160} animated />
Waveform

Animated audio waveform.

<Waveform active={isListening} />
BookCard
<BookCard
  title="L'alchimiste"
  author="Paulo Coelho"
  coverUrl="..."
  progress={15}
  onPress={openBook}
/>
10. Voice Command Handling

Create a global voice handler.

async function handleVoiceCommand(audioFile: any) {
  const result = await voiceService.sendCommand(audioFile);

  switch (result.action?.type) {
    case "NAVIGATE":
      navigation.navigate(result.action.screen);
      break;

    case "PLAY_AUDIO":
      playAudio(result.action.payload.audioUrl);
      break;

    case "UPDATE_SETTING":
      updateUserSettings(result.action.payload);
      break;

    default:
      speak(result.responseText);
  }
}
11. Accessibility Requirements

Very important.

The app must support:

Large text mode
High contrast mode
Voice feedback
Big buttons
Simple layouts
No complex menus
Every major action should be possible by voice
Every screen should have a microphone button

Use accessibility labels:

<TouchableOpacity
  accessible
  accessibilityLabel="Scanner un livre"
  accessibilityHint="Ouvre la caméra pour scanner une page"
>
12. MVP Priority

Build in this order:

Phase 1
Splash screen
Home screen
Voice assistant screen
Static UI
Phase 2
Camera scan screen
Send image to backend
Display extracted text
Phase 3
Reading screen
Play/pause audio
Speed/language controls
Phase 4
Voice command API integration
Navigation by voice
Phase 5
Smart mode detection
Profile settings
Accessibility adaptation
13. Example UI Text

Use these texts:

Salam !
Que veux-tu faire aujourd’hui ?

Je t’écoute...

Scanne un livre

Continue ma lecture

Pose une question

Bibliothèque en ligne

Mes lectures

Mode adapté activé

L’application est configurée spécialement pour toi.
14. Design Notes

The app should feel like:

Siri + Kindle + Google Lens + Accessibility Assistant

But adapted for Moroccan users.

Important:

Do not overload screens.
Always keep a mic button visible.
Use yellow/gold as the main action color.
Use navy for premium/AI feeling.
Use cream background for warmth.
Make the mascot friendly, not childish.
15. Final Product Goal

The frontend should allow the user to:

Open the app
Speak to RafiqAI
Scan a book
Listen to the book
Ask questions
Continue reading later
Change voice/language/speed
Use the app without touching the screen

Final positioning:

RafiqAI is a fully voice-first AI reading companion that makes books accessible for everyone.