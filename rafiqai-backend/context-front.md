# RafiqAI frontend - contexte actuel

Derniere mise a jour: 2026-05-15.

## Vue generale
- Frontend mobile React Native avec Expo et TypeScript, situe dans `rafiqai-frontend/`.
- Experience visee: assistant de lecture voice-first pour utilisateurs malvoyants, dyslexiques, illetres ou ayant besoin d'aide de lecture.
- Langues/metiers cote UI: darija, arabe, francais. Les types frontend utilisent actuellement `darija | ar | fr`, alors que le backend utilise `darija | arabic | french`.
- L'application est visuellement avancee et navigable, mais l'integration backend est encore majoritairement mockee.

## Stack et configuration
- `package.json`: Expo `~54.0.0`, React `19.1.0`, React Native `0.81.5`, React Navigation, Zustand, Axios, Expo Camera/AV/Speech/FileSystem, Reanimated, AsyncStorage, lucide-react-native.
- Scripts: `npm start`, `npm run android`, `npm run ios`, `npm run web`, `npm run typecheck`.
- `tsconfig.json`: strict TypeScript, alias `@/* -> src/*`.
- `babel.config.js`: preset Expo + plugin Reanimated.
- `app.json`: app Expo `RafiqAI`, portrait, scheme `rafiqai`, permissions camera/micro, plugin `expo-camera`.
- `package-lock.json`: lock npm present et volumineux.
- Deux images PNG "ChatGPT Image..." existent a la racine du frontend mais ne sont pas utilisees par le code actuel.
- Le fichier `rafiqai-frontend/cd` est vide.

## Entree et navigation
- `App.tsx`: wrappe `GestureHandlerRootView`, `SafeAreaProvider`, `NavigationContainer`, `StatusBar`, puis `AppNavigator`.
- `src/navigation/AppNavigator.tsx`: stack sans header avec `Splash`, `SmartModeOnboarding`, `MainTabs`, `ScanBook`, `Reading`, `VoiceCommands`, `QA`.
- `src/navigation/BottomTabs.tsx`: tabs `Home`, `Library`, `Voice`, `MyReadings`, `Profile` avec `BottomNav` custom.
- `src/types/navigation.ts`: types `RootStackParamList`, `BottomTabParamList`, payload lecture.

## Ecrans actuels
- `SplashScreen`: ecran marque/mascotte, waveform, wake word "Rafiq", bouton vers onboarding ou tabs selon `onboardingDone`.
- `SmartModeOnboardingScreen`: 3 questions UI pour detecter `normal`, `malvoyant`, `dyslexie`, `aveugle`; stocke dans Zustand.
- `HomeScreen`: dashboard avec actions scanner, bibliotheque, lectures, QA, commandes vocales et derniere lecture mock.
- `LibraryScreen`: recherche locale dans les livres mock, categories, cartes livres, navigation vers lecture.
- `ScanBookScreen`: camera Expo, permission, cadre de scan, capture; utilise `getMockScanResult()` au lieu de poster au backend.
- `ReadingScreen`: affichage livre, progression, controles lecture statiques, settings langue/vitesse/mode, extrait/scannedText, bouton voix.
- `QAScreen`: chat local avec reponses mockees; TTS local Expo Speech pour ecouter les reponses.
- `VoiceAssistantScreen`: ecran sombre d'ecoute; `simulateCommand("Rafiq, scanne un livre")` et navigation mock vers scan.
- `MyReadingsScreen`: tabs `En cours`, `Termines`, `Signets` sur les livres mock.
- `ProfileScreen`: profil local par defaut, preferences lecture, logout local.
- `VoiceCommandsScreen`: liste d'exemples de commandes vocales.

## Composants UI
- `AppButton`: bouton avec variants, icone lucide optionnelle, loading/disabled.
- `AppCard`: carte pressable ou container simple.
- `Mascot`: mascotte dessinee en React Native Views/Reanimated.
- `VoiceButton`: bouton micro avec pulse anime.
- `Waveform`: barres animees Reanimated.
- `BookCard` + `Progress`: cartes livres verticales/horizontales.
- `BottomNav`: navigation basse custom avec bouton micro central.
- `Screen`: SafeArea + scroll optionnel.
- `AccessibilityBadge`: badge mode accessibilite avec icones.

## State management
- `src/store/userStore.ts`: Zustand persist dans AsyncStorage, profil local par defaut (`Salma`), langue, voix, vitesse, smart mode, onboarding, logout.
- `src/store/readingStore.ts`: livres mock, livre actif, texte scanne, ajout d'un livre scanne local.
- `src/store/voiceStore.ts`: etat `idle/listening/processing/speaking`, transcript/reponse, simulation de commande.
- Pas encore de stockage token JWT backend, ni de profil backend reel dans le store.

## Services frontend
- `src/services/api.ts`: Axios base URL actuelle `http://localhost:8000/api`.
- `voiceService.ts`: envoie `multipart/form-data` vers `/voice/command` avec audio/userId/currentScreen, mais le backend actuel attend surtout une commande texte sur `/agent/command` ou `/voice/command` sans audio.
- `bookService.ts`: `scanBook()` poste vers `/book/scan`, `askBook()` vers `/book/ask`; ces routes n'existent pas dans le backend actuel. Le backend reel expose `/ocr/scan` et `/qa/chat`.
- `ttsService.ts`: demande `/tts`, route absente du backend actuel; fallback local avec `expo-speech` utilise dans QA.
- Les services contiennent encore plusieurs mocks (`getMockCommand`, `getMockScanResult`).

## Types et donnees
- `types/user.ts`: `Language = "darija" | "ar" | "fr"`, `SmartMode`, `UserProfile`, `SmartModeAnswers`.
- `types/book.ts`: `Book`, `ScanResult`.
- `types/voice.ts`: `VoiceIntent`, `VoiceState`, `VoiceCommandResponse`, `ChatMessage`.
- `data/mockBooks.ts`: 6 livres mock, covers via `picsum.photos`, categories, progression, descriptions. Certaines chaines arabes sont encodees en mojibake.

## Utils et constantes
- `detectSmartMode.ts`: derive le mode depuis les reponses onboarding, fournit label et scale.
- `permissions.ts`: permission camera Expo.
- `colors.ts`: palette warm yellow/navy/cream avec quelques couleurs secondaires.
- `spacing.ts`, `typography.ts`: tokens simples.

## Etat d'integration backend
- Le frontend pointe vers `http://localhost:8000/api`, mais le backend n'a pas de prefix `/api`.
- Les contrats dans `project.md` sont anciens: `/voice/command` audio, `/book/scan`, `/book/ask`, `/tts`.
- Le backend reel expose plutot:
  - `POST /agent/command` pour orchestration commande vocale texte.
  - `POST /agent/wake`, `/agent/first-contact`, `/agent/select-language`.
  - `GET /auth/questions`, `POST /auth/identify`, `POST /auth/answer-question`, `POST /auth/verify-token`.
  - `POST /ocr/scan` pour scan image.
  - `GET /library/search`, `/library/popular`, `/library/book/{id}`, `/library/book/{id}/chapter/{n}`.
  - `POST /qa/chat`, `/qa/simplify`.
  - `POST /voice/session/start`, `PUT /voice/session/{id}/update`, `GET /voice/session/resume/{user_id}`.
- Il n'existe pas encore de route backend TTS dediee; Expo Speech est donc le chemin TTS fonctionnel cote app.

## Ecarts importants a resoudre
- Harmoniser les codes langue: frontend `ar/fr`, backend `arabic/french`.
- Remplacer `API_BASE_URL` par `http://localhost:8000` ou ajouter un prefix `/api` cote backend.
- Remplacer `bookService.scanBook()` par un appel `/ocr/scan` avec `image`, `language`, `disability_type`.
- Remplacer `bookService.askBook()` par `/qa/chat` ou `/agent/command` selon le flux.
- Remplacer `voiceService.sendCommand()` par un flux reel: speech-to-text local/app ou backend STT a ajouter, puis `POST /agent/command`.
- Ajouter stockage JWT et profil backend dans `userStore`.
- Brancher onboarding vocal backend (`/auth/questions`, `/auth/answer-question`, `/auth/identify`) au lieu du questionnaire UI uniquement local.
- Brancher lecture/progression sur `/voice/session/*` et `/library/bookmark`.
- Corriger l'encodage mojibake dans `project.md`, `mockBooks.ts` et plusieurs textes UI/backend si les accents/arabe doivent etre affiches correctement.
- Ajouter tests/typecheck frontend apres integration; aucun test frontend n'est present actuellement.

## Priorites frontend recommandees
- Creer une couche `languageMapper` entre UI et backend.
- Reviser `src/services/api.ts`, `voiceService.ts`, `bookService.ts`, `ttsService.ts` selon les routes reelles.
- Ajouter un store auth: token, user backend, verification token au lancement.
- Connecter `ScanBookScreen` a `/ocr/scan` et afficher les livres trouves.
- Connecter `LibraryScreen` a `/library/search` et `/library/popular`.
- Connecter `ReadingScreen` aux chapitres backend et aux sessions de lecture.
- Connecter `QAScreen` a `/qa/chat`.
- Garder Expo Speech comme TTS local tant que le backend n'a pas `/tts`.
